import {
  FormDataField,
  FormDataFile,
  HttpCall,
  HttpHeaders,
  parseUri,
} from '../model/http-call'
import { byteLength } from '../utils/conversion-helper'
import { getContentType } from '../utils/parser'
import { toDisplayString } from '../utils/to-display-string'

import { callStore } from './call-store'

export type InterceptorOptions = {
  /** Urls matching any of these are never recorded. */
  ignoredPatterns?: RegExp[]
  /** Hosts (or host:port) that are never recorded. */
  ignoredHosts?: string[]
  /**
   * Content types whose request and response bodies are recorded as a
   * placeholder. `FormData` counts as `multipart/form-data`.
   */
  ignoredContentTypes?: RegExp
}

const DEFAULT_IGNORED_PATTERNS: RegExp[] = [
  // Metro / dev tooling chatter that would drown out real api calls.
  /\/symbolicate$/,
  /\/logs$/,
  /\/inspector\/device/,
  /\/hot$/,
  /localhost:8081/,
  /:9090\//,
]

const META_KEY = '__networkInspector'

type RequestMeta = {
  method: string
  url: string
  requestHeaders: HttpHeaders
  callId?: number
  startedAt: number
  finished: boolean
}

type PatchedXhr = XMLHttpRequest & {
  [META_KEY]?: RequestMeta
  responseType?: string
  response?: unknown
  responseText?: string
}

let patched = false
let options: InterceptorOptions = {}
let originalOpen: XMLHttpRequest['open'] | null = null
let originalSend: XMLHttpRequest['send'] | null = null
let originalSetRequestHeader: XMLHttpRequest['setRequestHeader'] | null = null

// `test` on a `g` or `y` regex resumes from its last match, which would let
// every other matching call through.
const matches = (pattern: RegExp, value: string): boolean => {
  pattern.lastIndex = 0

  const matched = pattern.test(value)

  pattern.lastIndex = 0

  return matched
}

const isIgnoredContentType = (contentType: string): boolean =>
  options.ignoredContentTypes != null &&
  matches(options.ignoredContentTypes, contentType)

const shouldIgnore = (url: string): boolean => {
  const patterns = [
    ...DEFAULT_IGNORED_PATTERNS,
    ...(options.ignoredPatterns ?? []),
  ]

  if (patterns.some((pattern) => matches(pattern, url))) {
    return true
  }

  const { server } = parseUri(url)

  return (options.ignoredHosts ?? []).includes(server)
}

const parseResponseHeaders = (raw: string | null): HttpHeaders => {
  if (!raw) {
    return {}
  }

  return raw
    .trim()
    .split(/[\r\n]+/)
    .reduce<HttpHeaders>((accumulator, line) => {
      const separatorIndex = line.indexOf(':')

      if (separatorIndex === -1) {
        return accumulator
      }

      const key = line.substring(0, separatorIndex).trim()
      const value = line.substring(separatorIndex + 1).trim()

      accumulator[key] = value

      return accumulator
    }, {})
}

type ParsedBody = {
  body: unknown
  size: number
  formDataFields?: FormDataField[]
  formDataFiles?: FormDataFile[]
}

const isFormData = (data: unknown): boolean =>
  Array.isArray((data as { _parts?: unknown } | null | undefined)?._parts)

const recordRequestBody = (data: unknown, headers: HttpHeaders): ParsedBody => {
  const parsed = parseRequestBody(data)
  // RN adds the multipart header natively, after the interceptor has run.
  const contentType = isFormData(data)
    ? 'multipart/form-data'
    : getContentType(headers)

  if (parsed.body != null && isIgnoredContentType(contentType)) {
    return {
      body: `[Body of type ${contentType} not recorded]`,
      size: parsed.size,
    }
  }

  return parsed
}

const parseRequestBody = (data: unknown): ParsedBody => {
  if (data == null) {
    return { body: null, size: 0 }
  }

  if (typeof data === 'string') {
    return { body: data, size: byteLength(data) }
  }

  // react-native's FormData keeps its entries on `_parts`.
  const { _parts: parts } = data as { _parts?: [string, unknown][] }

  if (Array.isArray(parts)) {
    const fields: FormDataField[] = []
    const files: FormDataFile[] = []
    let size = 0

    parts.forEach(([name, value]) => {
      if (value != null && typeof value === 'object') {
        const file = value as {
          name?: string
          uri?: string
          type?: string
          size?: number
        }

        files.push({
          fileName: file.name ?? file.uri ?? name,
          contentType: file.type ?? 'unknown',
          length: file.size ?? -1,
        })
        size += file.size ?? 0
      } else {
        const stringValue = toDisplayString(value)

        fields.push({ name, value: stringValue })
        size += byteLength(name) + byteLength(stringValue)
      }
    })

    return {
      body: '[FormData]',
      size,
      formDataFields: fields.length > 0 ? fields : undefined,
      formDataFiles: files.length > 0 ? files : undefined,
    }
  }

  const blobSize = (data as { size?: number }).size
  const bufferSize = (data as { byteLength?: number }).byteLength

  if (typeof blobSize === 'number' || typeof bufferSize === 'number') {
    return {
      body: '[Binary body]',
      size: blobSize ?? bufferSize ?? 0,
    }
  }

  try {
    const serialized = JSON.stringify(data)

    return { body: serialized, size: byteLength(serialized) }
  } catch (exception) {
    return { body: toDisplayString(data), size: 0 }
  }
}

/*
 * Content types whose blob is worth decoding. Anchored on purpose: a loose
 * `xml` match would also catch Office files (`…openxmlformats-officedocument…`).
 */
const TEXT_CONTENT_TYPE =
  /^\s*(text\/|application\/(json|xml|javascript|x-javascript|x-ndjson|graphql|yaml|x-yaml|x-www-form-urlencoded)\s*(;|$)|[\w.-]+\/[\w.-]+\+(json|xml)\s*(;|$))/i

/**
 * RN's `fetch` always asks for a blob, so its JSON only exists natively and has
 * to be read back asynchronously. `xhr.response` is cached by RN: this is the
 * same Blob `fetch` gets, and reading it does not consume it.
 */
const getResponseBlob = (xhr: PatchedXhr): Blob | null => {
  // A failed request has no body; the getter would allocate an empty blob.
  if (xhr.responseType !== 'blob' || !xhr.status) {
    return null
  }

  try {
    return (xhr.response as Blob | null | undefined) ?? null
  } catch (exception) {
    return null
  }
}

const readBlobAsText = (
  blob: Blob,
  contentType: string,
  onText: (text: string) => void
) => {
  try {
    const reader = new FileReader()
    const charset = /charset="?([\w-]+)/i.exec(contentType)?.[1] ?? 'utf-8'

    // On failure the placeholder body simply stays in place.
    reader.onload = () => {
      // Referencing `blob` here keeps its native data alive during the read.
      if (blob && typeof reader.result === 'string') {
        onText(reader.result)
      }
    }
    reader.readAsText(blob, charset)
  } catch (exception) {
    // No FileReader, or the app already closed the blob.
  }
}

const readResponseBody = (xhr: PatchedXhr, contentType: string): unknown => {
  if (isIgnoredContentType(contentType)) {
    return `[Body of type ${contentType} not recorded]`
  }

  const {responseType} = xhr

  if (responseType === 'blob' || responseType === 'arraybuffer') {
    return `[Binary body of type ${contentType}]`
  }

  try {
    if (responseType === 'json') {
      return xhr.response
    }

    return xhr.responseText ?? xhr.response ?? null
  } catch (exception) {
    return null
  }
}

const finishCall = (xhr: PatchedXhr, errorMessage?: string) => {
  const meta = xhr[META_KEY]

  if (!meta || meta.finished || meta.callId == null) {
    return
  }

  meta.finished = true

  const finishedAt = Date.now()

  const headers = parseResponseHeaders(
    typeof xhr.getAllResponseHeaders === 'function'
      ? xhr.getAllResponseHeaders()
      : null
  )

  const contentType = getContentType(headers)
  const status = errorMessage ? -1 : xhr.status || -1
  const blob = errorMessage ? null : getResponseBlob(xhr)
  const blobSize = blob?.size
  const isEmptyBlob = blobSize === 0

  const body =
    errorMessage || isEmptyBlob ? null : readResponseBody(xhr, contentType)

  const contentLength = Number(
    headers['content-length'] ?? headers['Content-Length'] ?? NaN
  )

  const size = Number.isFinite(contentLength)
    ? contentLength
    : blobSize ??
      byteLength(typeof body === 'string' ? body : JSON.stringify(body ?? ''))

  const { callId } = meta
  const response = { time: finishedAt, status, size, headers, body }

  callStore.updateCall(callId, {
    loading: false,
    duration: finishedAt - meta.startedAt,
    response,
    error: errorMessage ? { error: errorMessage } : undefined,
  })

  if (
    blob &&
    !isEmptyBlob &&
    TEXT_CONTENT_TYPE.test(contentType) &&
    !isIgnoredContentType(contentType)
  ) {
    // The call is already listed as finished; only its body arrives late. If it
    // was deleted meanwhile, `updateCall` does nothing.
    readBlobAsText(blob, contentType, (text) => {
      callStore.updateCall(callId, { response: { ...response, body: text } })
    })
  }
}

/** Replaces the filters, also while calls are already being recorded. */
export const setInterceptorOptions = (nextOptions: InterceptorOptions) => {
  options = nextOptions
}

/**
 * Starts recording every XMLHttpRequest (covers fetch and axios in RN).
 * While already recording, it only replaces the filters, if any are given.
 */
export const startNetworkLogging = (nextOptions?: InterceptorOptions) => {
  if (patched) {
    if (nextOptions) {
      setInterceptorOptions(nextOptions)
    }

    return
  }

  const XHR = (global as { XMLHttpRequest?: typeof XMLHttpRequest })
    .XMLHttpRequest

  if (!XHR) {
    return
  }

  options = nextOptions ?? {}
  patched = true

  // Capturing prototype methods to restore them later is the whole point
  // of the patch, so the unbound-method warning does not apply here.
  /* eslint-disable @typescript-eslint/unbound-method */
  const nativeOpen = XHR.prototype.open
  const nativeSend = XHR.prototype.send
  const nativeSetRequestHeader = XHR.prototype.setRequestHeader
  /* eslint-enable @typescript-eslint/unbound-method */

  originalOpen = nativeOpen
  originalSend = nativeSend
  originalSetRequestHeader = nativeSetRequestHeader

  XHR.prototype.open = function open(
    this: PatchedXhr,
    method: string,
    url: string,
    ...rest: unknown[]
  ) {
    this[META_KEY] = {
      method: (method ?? 'GET').toUpperCase(),
      url,
      requestHeaders: {},
      startedAt: Date.now(),
      finished: false,
    }

    return (nativeOpen as (...args: unknown[]) => void).call(
      this,
      method,
      url,
      ...rest
    )
  } as XMLHttpRequest['open']

  XHR.prototype.setRequestHeader = function setRequestHeader(
    this: PatchedXhr,
    header: string,
    value: string
  ) {
    const meta = this[META_KEY]

    if (meta) {
      meta.requestHeaders[header] = value
    }

    return nativeSetRequestHeader.call(this, header, value)
  }

  XHR.prototype.send = function send(this: PatchedXhr, data?: unknown) {
    const meta = this[META_KEY]

    if (meta && !shouldIgnore(meta.url)) {
      const startedAt = Date.now()
      const parsed = recordRequestBody(data, meta.requestHeaders)
      const { server, endpoint, secure, queryParameters } = parseUri(meta.url)

      const call: HttpCall = {
        id: callStore.createId(),
        createdTime: startedAt,
        client: 'XMLHttpRequest',
        loading: true,
        secure,
        method: meta.method,
        endpoint,
        server,
        uri: meta.url,
        duration: 0,
        request: {
          time: startedAt,
          size: parsed.size,
          headers: meta.requestHeaders,
          body: parsed.body,
          contentType: getContentType(meta.requestHeaders),
          queryParameters,
          cookies: [],
          formDataFields: parsed.formDataFields,
          formDataFiles: parsed.formDataFiles,
        },
      }

      meta.callId = call.id
      meta.startedAt = startedAt
      callStore.addCall(call)

      this.addEventListener?.('readystatechange', () => {
        if (this.readyState === 4) {
          finishCall(this)
        }
      })
      this.addEventListener?.('error', () => finishCall(this, 'Network error'))
      this.addEventListener?.('timeout', () => finishCall(this, 'Timeout'))
      this.addEventListener?.('abort', () => finishCall(this, 'Request aborted'))
    }

    return (nativeSend as (...args: unknown[]) => void).call(this, data)
  } as XMLHttpRequest['send']
}

/** Restores the untouched XMLHttpRequest prototype. */
export const stopNetworkLogging = () => {
  if (!patched) {
    return
  }

  const XHR = (global as { XMLHttpRequest?: typeof XMLHttpRequest })
    .XMLHttpRequest

  if (XHR) {
    if (originalOpen) {
      XHR.prototype.open = originalOpen
    }

    if (originalSend) {
      XHR.prototype.send = originalSend
    }

    if (originalSetRequestHeader) {
      XHR.prototype.setRequestHeader = originalSetRequestHeader
    }
  }

  patched = false
}

export const isNetworkLoggingStarted = () => patched
