// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import { toDisplayString } from './to-display-string'

const EMPTY_BODY = 'Body is empty'
const UNKNOWN_CONTENT_TYPE = 'Unknown'
const APPLICATION_JSON = 'application/json'

/** Case insensitive content type lookup. */
export const getContentType = (
  headers?: Record<string, string> | null
): string => {
  if (!headers) {
    return UNKNOWN_CONTENT_TYPE
  }

  const key = Object.keys(headers).find(
    (header) => header.toLowerCase() === 'content-type'
  )

  return key ? headers[key] : UNKNOWN_CONTENT_TYPE
}

const parseJson = (value: unknown): string => {
  try {
    return JSON.stringify(value, null, 2)
  } catch (exception) {
    return toDisplayString(value)
  }
}

const decodeJson = (body: string): unknown => {
  try {
    return JSON.parse(body)
  } catch (exception) {
    return body
  }
}

/** Pretty prints JSON, passes text through. */
export const formatBody = (body: unknown, contentType?: string): string => {
  try {
    if (body == null) {
      return EMPTY_BODY
    }

    if (
      !contentType?.toLowerCase().includes(APPLICATION_JSON)
    ) {
      const raw = typeof body === 'string' ? body : parseJson(body)

      return raw.length > 0 ? raw : EMPTY_BODY
    }

    if (typeof body === 'string') {
      if (body.length === 0) {
        return EMPTY_BODY
      }

      // Minified json — decode then let the encoder pretty print it.
      return parseJson(decodeJson(body))
    }

    return parseJson(body)
  } catch (exception) {
    return `Failed to parse ${toDisplayString(body)}`
  }
}
