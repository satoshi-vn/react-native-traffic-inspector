import React, { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import {
  Navigation,
  NavigationFunctionComponent,
  OptionsModalPresentationStyle,
} from 'react-native-navigation'

import {
  networkInspector,
  NetworkInspectorConfig,
} from '../core/network-inspector'
import { useInspectorVisible } from '../hooks/use-calls'
import { InspectorBubble } from '../ui/inspector-bubble'
import { NetworkInspectorView } from '../ui/network-inspector-view'
import { InspectorThemeProvider } from '../ui/theme'

const INSPECTOR_SCREEN = 'trafficInspector.Screen'
const INSPECTOR_BUBBLE = 'trafficInspector.Bubble'

export type NetworkInspectorNavigationOptions = NetworkInspectorConfig & {
  /** Lifts the floating launcher above a bottom tab bar. Defaults to 60. */
  bubbleBottom?: number
}

// Read by the bubble overlay, which RNN renders in its own component tree.
let bubbleBottom: number | undefined

/*
 * Keeps the launcher alive when the app clears overlays itself, e.g. a forced
 * logout that calls `Navigation.dismissAllOverlays()` before resetting the
 * root. RNN unmounts the overlay's React tree when it is dismissed, so the
 * bubble tracks whether it is mounted and puts itself back when it is not.
 */
let inspectorReady = false
let bubbleEnabled = false
let bubbleMounted = false
let bubbleShowPending = false

const showBubbleOverlay = () => {
  bubbleShowPending = true

  Navigation.showOverlay({
    component: {
      name: INSPECTOR_BUBBLE,
      options: {
        overlay: { interceptTouchOutside: false },
        layout: { componentBackgroundColor: 'transparent' },
      },
    },
  }).catch(() => {
    bubbleShowPending = false
  })
}

const restoreBubble = () => {
  if (bubbleEnabled && !bubbleMounted && !bubbleShowPending) {
    showBubbleOverlay()
  }
}

const NetworkInspectorScreen: NavigationFunctionComponent = ({
  componentId,
}) => (
  <InspectorThemeProvider theme={networkInspector.config.theme}>
    <NetworkInspectorView
      onClose={() => {
        Navigation.dismissModal(componentId).catch(() => undefined)
      }}
    />
  </InspectorThemeProvider>
)

/** Opens the inspector as a full screen modal above the current screen. */
export const showNetworkInspector = () => {
  // Guard against stacking a second modal on top of the open one.
  if (!inspectorReady || networkInspector.isVisible()) {
    return
  }

  // Showing marks the inspector visible, which unmounts the bubble overlay.
  // Without restoring it the launcher is gone for good whenever the modal fails.
  const onShowFailed = (error: unknown) => {
    networkInspector.hide()
    console.warn('[react-native-traffic-inspector] showModal failed', error)
  }

  networkInspector.show()

  try {
    // `Commands.showModal` parses and crawls the layout synchronously before it
    // ever reaches native, so a bad layout throws here instead of rejecting.
    Navigation.showModal({
      component: {
        name: INSPECTOR_SCREEN,
        options: {
          // A screen of its own, not a card sheet stacked over the app.
          modalPresentationStyle: OptionsModalPresentationStyle.fullScreen,
          topBar: { visible: false },
          statusBar: { visible: true },
        },
      },
    }).catch(onShowFailed)
  } catch (error) {
    onShowFailed(error)
  }
}

const NetworkInspectorBubbleOverlay = () => {
  const inspectorVisible = useInspectorVisible()

  useEffect(() => {
    bubbleMounted = true
    bubbleShowPending = false

    return () => {
      bubbleMounted = false
      // Dismissed by someone else: show it again once the dismissal settles.
      setTimeout(restoreBubble, 0)
    }
  }, [])

  // The overlay floats above the modal too, so get it out of the way while
  // the inspector itself is on screen.
  if (inspectorVisible) {
    return null
  }

  /*
   * `collapsable={false}` is load bearing on Android. With `interceptTouchOutside`
   * set, RNN hit-tests the overlay itself (OverlayTouchDelegate.isInsideView →
   * MotionEvent.coordinatesInsideView): for each child of the react surface it
   * takes that child's FIRST CHILD and matches its hitRect against the event.
   * That only lines up when the surface's child is a full screen wrapper whose
   * first child is the content, positioned in the wrapper's coordinates. Without
   * this prop React Native flattens this wrapper away — it has no style or touch
   * handling of its own — leaving the bubble as the surface's child, so the
   * hitRect read back is the bubble's own 0,0-90,90 local box, compared against
   * a full screen event coordinate. Every tap then misses, counts as "outside",
   * and is handed to the app underneath: the bubble looks dead.
   */
  return (
    <View
      collapsable={false}
      pointerEvents={"box-none"}
      style={StyleSheet.absoluteFill}
    >
      <InspectorBubble bottom={bubbleBottom} onPress={showNetworkInspector} />
    </View>
  )
}

/**
 * Starts recording http calls and registers the inspector screens. Must run
 * before `registerAppLaunchedListener` fires. Outside dev builds it does
 * nothing unless `enabled: true` is passed, and the functions that show the
 * inspector and its launcher do nothing either.
 */
export const setupNetworkInspector = ({
  bubbleBottom: bottom,
  ...config
}: NetworkInspectorNavigationOptions = {}) => {
  bubbleBottom = bottom

  if (!networkInspector.start(config)) {
    return
  }

  inspectorReady = true

  // Handy from the React Native DevTools console: showNetworkInspector()
  ;(globalThis as { showNetworkInspector?: () => void }).showNetworkInspector =
    showNetworkInspector

  Navigation.registerComponent(
    INSPECTOR_SCREEN,
    () => NetworkInspectorScreen,
    () => NetworkInspectorScreen
  )
  Navigation.registerComponent(
    INSPECTOR_BUBBLE,
    () => NetworkInspectorBubbleOverlay,
    () => NetworkInspectorBubbleOverlay
  )

  // Covers dismissals the close button does not go through, e.g. a swipe.
  Navigation.events().registerModalDismissedListener(() => {
    networkInspector.hide()
  })

  // Backstop for the unmount hook above: after any navigation command (a
  // `dismissAllOverlays`, a `setRoot`, ...) put the launcher back if it is gone.
  Navigation.events().registerCommandCompletedListener(() => {
    restoreBubble()
  })
}

/** Shows the draggable launcher on top of every screen. */
export const showNetworkInspectorBubble = () => {
  if (!inspectorReady) {
    return
  }

  // A dev reload re-runs this while the previous overlay and any open
  // inspector modal are still on the native stack — clear them first.
  Navigation.dismissAllModals().catch(() => undefined)
  Navigation.dismissAllOverlays().catch(() => undefined)
  networkInspector.hide()

  bubbleEnabled = true
  showBubbleOverlay()
}
