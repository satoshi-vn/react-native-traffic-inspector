// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

/** Colour palette used across the inspector screens. */
export const InspectorColors = {
  red: '#ff3f34',
  lightRed: '#ff5e57',
  green: '#05c46b',
  grey: '#808e9b',
  orange: '#ffa801',
} as const

export const DEFAULT_MAX_CALLS_COUNT = 1000

/** Characters kept across all recorded bodies. */
export const DEFAULT_MAX_TOTAL_BODY_SIZE = 50000000

/** Response bodies above this length are hidden behind a "Show body" button. */
export const LARGE_OUTPUT_SIZE = 100000
