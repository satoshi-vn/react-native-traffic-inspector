/**
 * Stringifies a value of unknown shape without falling back to
 * `[object Object]`, which is what a plain `String(value)` would produce.
 */
export const toDisplayString = (value: unknown): string => {
  if (typeof value === 'string') {
    return value
  }

  if (value == null) {
    return ''
  }

  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    return value.toString()
  }

  try {
    return JSON.stringify(value) ?? ''
  } catch (exception) {
    return '[Unserializable value]'
  }
}
