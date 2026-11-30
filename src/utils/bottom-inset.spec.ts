import { getAndroidBottomInset, NAVIGATION_BAR_HEIGHT } from './bottom-inset'

// Heights in dp of a 1080x2400 phone at 450 dpi with three button navigation.
const screenHeight = 853.3
const statusBarHeight = 26

describe('getAndroidBottomInset', () => {
  it.each([
    ['below the status bar only', screenHeight - statusBarHeight],
    ['over the whole screen', screenHeight],
    ['with a rounding difference', screenHeight - statusBarHeight - 1],
  ])('adds space to a view drawn %s', (_name, viewHeight) => {
    expect(
      getAndroidBottomInset({ viewHeight, screenHeight, statusBarHeight })
    ).toBe(NAVIGATION_BAR_HEIGHT)
  })

  it.each([
    ['three button', 48],
    ['gesture', 24],
    ['thin gesture', 16],
  ])('adds none above a %s navigation bar', (_name, navigationBar) => {
    const viewHeight = screenHeight - statusBarHeight - navigationBar

    expect(
      getAndroidBottomInset({ viewHeight, screenHeight, statusBarHeight })
    ).toBe(0)
  })

  it('adds none while the keyboard shrinks the view', () => {
    expect(
      getAndroidBottomInset({ viewHeight: 500, screenHeight, statusBarHeight })
    ).toBe(0)
  })

  it.each([0, null, undefined])(
    'still adds space when the status bar height is %s',
    (unknownHeight) => {
      expect(
        getAndroidBottomInset({
          viewHeight: screenHeight - statusBarHeight,
          screenHeight,
          statusBarHeight: unknownHeight,
        })
      ).toBe(NAVIGATION_BAR_HEIGHT)
    }
  )
})
