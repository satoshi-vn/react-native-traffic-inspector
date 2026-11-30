// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import { byteLength } from '../utils/conversion-helper'
import { toDisplayString } from '../utils/to-display-string'

export type HttpHeaders = Record<string, string>

export type FormDataField = {
  name: string
  value: string
}

export type FormDataFile = {
  fileName: string
  contentType: string
  length: number
}

export type HttpRequest = {
  /** Epoch millis at which the request left the device. */
  time: number
  size: number
  headers: HttpHeaders
  body: unknown
  contentType: string
  queryParameters: Record<string, string>
  cookies: string[]
  formDataFields?: FormDataField[]
  formDataFiles?: FormDataFile[]
}

export type HttpResponse = {
  /** Epoch millis at which the response landed. */
  time: number
  /** `-1` means the call failed before a status was received. */
  status: number
  size: number
  headers: HttpHeaders
  body: unknown
}

export type HttpError = {
  error: string
  stackTrace?: string
}

export type HttpCall = {
  id: number
  createdTime: number
  client: string
  loading: boolean
  secure: boolean
  method: string
  endpoint: string
  server: string
  uri: string
  /** Round trip time in millis. */
  duration: number
  request?: HttpRequest
  response?: HttpResponse
  error?: HttpError
}

type ParsedUri = {
  server: string
  endpoint: string
  secure: boolean
  queryParameters: Record<string, string>
}

/**
 * Splits a url: `server` is the host, `endpoint` the path.
 * Falls back to treating the whole string as the endpoint for relative urls.
 */
export const parseUri = (uri: string): ParsedUri => {
  const match = /^(https?):\/\/([^/?#]+)([^?#]*)(\?[^#]*)?/i.exec(uri)

  if (!match) {
    const [path, query] = uri.split('?')

    return {
      server: '',
      endpoint: path || '/',
      secure: false,
      queryParameters: parseQueryParameters(query),
    }
  }

  const [, scheme, host, path, query] = match

  return {
    server: host,
    endpoint: path && path.length > 0 ? path : '/',
    secure: scheme.toLowerCase() === 'https',
    queryParameters: parseQueryParameters(query),
  }
}

const parseQueryParameters = (query?: string): Record<string, string> => {
  if (!query) {
    return {}
  }

  return query
    .replace(/^\?/, '')
    .split('&')
    .filter(Boolean)
    .reduce<Record<string, string>>((accumulator, pair) => {
      const separatorIndex = pair.indexOf('=')

      const key =
        separatorIndex === -1 ? pair : pair.substring(0, separatorIndex)

      const value =
        separatorIndex === -1 ? '' : pair.substring(separatorIndex + 1)

      try {
        accumulator[decodeURIComponent(key)] = decodeURIComponent(value)
      } catch (exception) {
        accumulator[key] = value
      }

      return accumulator
    }, {})
}

/*
 * Above this many bytes the body is piped to curl instead of passed as an
 * argument: macOS caps all arguments at ~1MB (`Argument list too long`) and
 * Linux caps each single one at 128KB, which one base64 image easily exceeds.
 */
const CURL_STDIN_THRESHOLD = 100000

// Wraps a value in single quotes for a POSIX shell. A `'` inside cannot be
// escaped in place, so it closes the quote, adds `\'` and reopens it.
const shellQuote = (value: string) => `'${value.replace(/'/g, `'\\''`)}'`

export const buildCurlCommand = (call: HttpCall): string => {
  const headers = call.request?.headers ?? {}
  let compressed = false
  let curl = 'curl'
  let stdin = ''

  curl += ` -X ${
    /^[A-Za-z]+$/.test(call.method) ? call.method : shellQuote(call.method)
  }`

  Object.entries(headers).forEach(([key, value]) => {
    if (key.toLowerCase() === 'accept-encoding' && `${value}`.includes('gzip')) {
      compressed = true
    }

    curl += ` -H ${shellQuote(`${key}: ${value}`)}`
  })

  const body = call.request?.body

  if (body != null) {
    let requestBody = typeof body === 'string' ? body : ''

    if (typeof body !== 'string') {
      try {
        requestBody = JSON.stringify(body)
      } catch (exception) {
        requestBody = toDisplayString(body)
      }
    }

    if (requestBody !== '' && requestBody.trim() !== '{}') {
      // Sent byte for byte either way: newlines are kept as is, since single
      // quotes span lines.
      if (byteLength(requestBody) > CURL_STDIN_THRESHOLD) {
        // `printf` is a shell builtin, so the argument limits do not apply to
        // it, and unlike a heredoc it adds no trailing newline.
        stdin = `printf %s ${shellQuote(requestBody)} | `
        curl += ' --data-binary @-'
      } else {
        // `--data-raw` stops curl reading a leading `@` as a file name.
        curl += ` --data-raw ${shellQuote(requestBody)}`
      }
    }
  }

  return `${stdin}${curl}${compressed ? ' --compressed' : ''} ${shellQuote(call.uri)}`
}

export const getStatusLabel = (call: HttpCall): string => {
  const status = call.response?.status

  if (status == null) {
    return '???'
  }

  if (status === -1) {
    return 'ERR'
  }

  if (status === 0) {
    return '???'
  }

  return `${status}`
}
