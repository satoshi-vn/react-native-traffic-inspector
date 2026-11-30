/** Height in dp of Android's three button bar, its tallest navigation bar. */
export const NAVIGATION_BAR_HEIGHT = 48

// Used when React Native could not read the status bar height.
const FALLBACK_STATUS_BAR_HEIGHT = 48

// Absorbs rounding. Smaller than the thinnest navigation bar (gesture mode).
const TOLERANCE = 12

/**
 * Space to keep free at the bottom of a view on Android.
 *
 * Edge to edge, a view can reach the bottom of the screen and sit under the
 * navigation bar. React Native does not report that bar's height, so this only
 * checks whether the view gets there: apart from the status bar, it then fills
 * the whole screen. When the system already keeps it above the bar, as in a
 * React Native `Modal`, the view is shorter and needs no extra space.
 */
export const getAndroidBottomInset = ({
  viewHeight,
  screenHeight,
  statusBarHeight,
}: {
  viewHeight: number
  screenHeight: number
  statusBarHeight?: number | null
}): number => {
  const topInset = statusBarHeight || FALLBACK_STATUS_BAR_HEIGHT
  const uncovered = screenHeight - topInset - viewHeight

  return uncovered < TOLERANCE ? NAVIGATION_BAR_HEIGHT : 0
}
