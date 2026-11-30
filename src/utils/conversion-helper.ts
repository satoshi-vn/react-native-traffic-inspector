// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

const KILOBYTE_AS_BYTE = 1000
const MEGABYTE_AS_BYTE = 1000000
const SECOND_AS_MILLISECOND = 1000
const MINUTE_AS_MILLISECOND = 60000
const formatDouble = (value: number) => value.toFixed(2)

export const formatBytes = (bytes: number): string => {
  if (bytes < 0) {
    return '-1 B'
  }

  if (bytes <= KILOBYTE_AS_BYTE) {
    return `${bytes} B`
  }

  if (bytes <= MEGABYTE_AS_BYTE) {
    return `${formatDouble(bytes / KILOBYTE_AS_BYTE)} kB`
  }

  return `${formatDouble(bytes / MEGABYTE_AS_BYTE)} MB`
}

export const formatTime = (timeInMillis: number): string => {
  if (timeInMillis < 0) {
    return '-1 ms'
  }

  if (timeInMillis <= SECOND_AS_MILLISECOND) {
    return `${timeInMillis} ms`
  }

  if (timeInMillis <= MINUTE_AS_MILLISECOND) {
    return `${formatDouble(timeInMillis / SECOND_AS_MILLISECOND)} s`
  }

  const minutes = Math.floor(timeInMillis / MINUTE_AS_MILLISECOND)
  const seconds = Math.floor(timeInMillis / SECOND_AS_MILLISECOND) % 60
  const millis = timeInMillis % SECOND_AS_MILLISECOND

  return `${minutes} min ${seconds} s ${millis} ms`
}

const padTimeUnit = (unit: number, length = 2) =>
  `${unit}`.padStart(length, '0')

/** `HH:mm:ss:SSS`, the format used by the call list rows. */
export const formatTimestamp = (epochMillis: number): string => {
  const date = new Date(epochMillis)

  return [
    padTimeUnit(date.getHours()),
    padTimeUnit(date.getMinutes()),
    padTimeUnit(date.getSeconds()),
    padTimeUnit(date.getMilliseconds(), 3),
  ].join(':')
}

export const formatDateTime = (epochMillis?: number): string => {
  if (epochMillis == null) {
    return ''
  }

  return new Date(epochMillis).toISOString()
}

/** UTF-8 byte length without pulling in a Buffer polyfill. */
export const byteLength = (value: string): number => {
  let bytes = 0

  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)

    if (code < 0x80) {
      bytes += 1
    } else if (code < 0x800) {
      bytes += 2
    } else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4
      index += 1
    } else {
      bytes += 3
    }
  }

  return bytes
}
