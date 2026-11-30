import { HttpCall, HttpHeaders } from '../model/http-call'

export type RedactionOptions = {
  /** Masks sensitive values in shared and saved logs. Defaults to `true`. */
  redactExports?: boolean
  /** Extra header, query parameter and body field names to mask. */
  redactedFields?: string[]
}

export const REDACTED = '***'

// Used instead of the original whenever masking it fails.
const REDACTION_FAILED = '[Not exported: redaction failed]'

// Matched against each word of a name: `X-Trading-Token`, `email_otp`, `otpCode`.
const SENSITIVE_WORDS = new Set([
  'auth',
  'authorization',
  'bearer',
  'cookie',
  'cookies',
  'credential',
  'credentials',
  'csrf',
  'cvc',
  'cvv',
  'jwt',
  'otp',
  'passcode',
  'passphrase',
  'passport',
  'passwd',
  'password',
  'pin',
  'pwd',
  'secret',
  'signature',
  'ssn',
  'token',
  'tokens',
  'totp',
  'xsrf',
])

// Matched anywhere in a name once its separators and casing are removed.
const SENSITIVE_PARTS =
  /password|passwd|passcode|secret|credential|apikey|accesskey|privatekey|appcheck|authorization|sessionid|idnumber|identitynumber|nationalid|idcard|cccd|cmnd|cardnumber|accountnumber|(token|otp)$/

let options: RedactionOptions = {}
let extraFields = new Set<string>()

const normalize = (name: string) =>
  name.replace(/[^a-z0-9]/gi, '').toLowerCase()

export const configureRedaction = (nextOptions: RedactionOptions) => {
  options = nextOptions
  extraFields = new Set((nextOptions.redactedFields ?? []).map(normalize))
}

const isSensitiveName = (name: string): boolean => {
  const normalized = normalize(name)

  if (extraFields.has(normalized) || SENSITIVE_PARTS.test(normalized)) {
    return true
  }

  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .some((word) => SENSITIVE_WORDS.has(word.toLowerCase()))
}

const decode = (value: string) => {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '))
  } catch (exception) {
    return value
  }
}

/** Masks credentials recognisable by shape, wherever they sit in a text. */
const redactText = (text: string): string =>
  text
    .replace(/\beyJ[\w-]{8,}\.[\w-]{4,}\.[\w-]*/g, REDACTED)
    .replace(/\b(Bearer|Basic)\s+[\w.~+/=-]{16,}/gi, `$1 ${REDACTED}`)
    .replace(/\b(https?:\/\/)[^\s/?#@"'<>]+@/gi, `$1${REDACTED}@`)
    .replace(
      /([?&#])([^=&#?\s"'<>]{1,128})=([^&#\s"'<>]*)/g,
      (match, separator: string, name: string) =>
        isSensitiveName(decode(name)) ? `${separator}${name}=${REDACTED}` : match
    )

/** For text that looks structured but cannot be parsed, e.g. cut JSON or XML. */
const redactMarkup = (text: string): string =>
  text
    .replace(
      /"([^"\\]{1,128})"(\s*:\s*)("[^"\\]*(?:\\[\s\S][^"\\]*)*(?:"|$)|-?\d[\d.eE+-]*)/g,
      (match, name: string, separator: string) =>
        isSensitiveName(name) ? `"${name}"${separator}"${REDACTED}"` : match
    )
    .replace(
      /<([\w:.-]{1,128})((?:\s[^<>]*)?)>([^<]+)(?=<\/)/g,
      (match, name: string, attributes: string) =>
        isSensitiveName(name) ? `<${name}${attributes}>${REDACTED}` : match
    )

const redactString = (text: string): string => {
  if (/^\s*[{[]/.test(text)) {
    let parsed: unknown

    try {
      parsed = JSON.parse(text)
    } catch (exception) {
      return redactText(redactMarkup(text))
    }

    const redacted = redactValue(parsed)

    // Untouched JSON keeps its exact formatting and number precision.
    return redacted === parsed ? text : JSON.stringify(redacted)
  }

  if (/^\s*</.test(text)) {
    return redactText(redactMarkup(text))
  }

  // Form body. Split instead of matched, since a value may hold any character.
  if (/^[^=&\s"'<>]{1,128}=/.test(text)) {
    return text
      .split('&')
      .map((pair) => {
        const name = pair.split('=', 1)[0]

        return name.length < pair.length && isSensitiveName(decode(name))
          ? `${name}=${REDACTED}`
          : redactText(pair)
      })
      .join('&')
  }

  return redactText(text)
}

/** Returns the same reference when there is nothing to mask. */
const redactValue = (value: unknown): unknown => {
  if (typeof value === 'string') {
    return redactString(value)
  }

  if (Array.isArray(value)) {
    const items = value.map(redactValue)

    return items.some((item, index) => item !== value[index]) ? items : value
  }

  if (value != null && typeof value === 'object') {
    const source = value as Record<string, unknown>
    const copy = { ...source }
    let changed = false

    Object.keys(source).forEach((key) => {
      copy[key] = redactEntry(key, source[key])
      changed = changed || copy[key] !== source[key]
    })

    return changed ? copy : value
  }

  return value
}

const redactEntry = (name: string, value: unknown): unknown => {
  // Flags such as `hasPassword` carry no secret and help with debugging.
  if (value == null || value === '' || typeof value === 'boolean') {
    return value
  }

  return isSensitiveName(name) ? REDACTED : redactValue(value)
}

const guard = <T, F>(redact: () => T, fallback: F): T | F => {
  try {
    return redact()
  } catch (exception) {
    return fallback
  }
}

const redactBody = (body: unknown): unknown =>
  guard(() => redactValue(body), REDACTION_FAILED)

const safeText = (text: string): string =>
  guard(() => redactString(text), REDACTION_FAILED)

const redactRecord = (record: HttpHeaders): HttpHeaders =>
  guard(() => redactValue(record ?? {}) as HttpHeaders, {})

/**
 * Copy of `call` that is safer to hand out: known credentials are masked in its
 * url, headers, bodies and errors. The recorded call itself is not changed.
 */
export const redactCall = (call: HttpCall): HttpCall => {
  if (options.redactExports === false) {
    return call
  }

  const { request, response, error } = call

  return {
    ...call,
    server: call.server.replace(/^.*@/, `${REDACTED}@`),
    endpoint: safeText(call.endpoint),
    uri: safeText(call.uri),
    request: request && {
      ...request,
      headers: redactRecord(request.headers),
      queryParameters: redactRecord(request.queryParameters),
      cookies: (request.cookies ?? []).map(() => REDACTED),
      body: redactBody(request.body),
      formDataFields: request.formDataFields?.map((field) => ({
        ...field,
        value: isSensitiveName(field.name) ? REDACTED : safeText(field.value),
      })),
    },
    response: response && {
      ...response,
      headers: redactRecord(response.headers),
      body: redactBody(response.body),
    },
    error: error && {
      error: safeText(error.error),
      stackTrace: error.stackTrace && safeText(error.stackTrace),
    },
  }
}
