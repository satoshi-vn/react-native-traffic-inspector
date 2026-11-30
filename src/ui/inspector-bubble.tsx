import React, { useMemo, useRef } from 'react'
import {
  Animated,
  PanResponder,
  StyleSheet,
  TouchableOpacity,
} from 'react-native'

import { InspectorColors } from '../core/constants'
import { networkInspector } from '../core/network-inspector'

import { Icon } from './components/icon'

export type InspectorBubbleProps = {
  /** Distance from the bottom edge. */
  bottom?: number
  /** Distance from the right edge. */
  right?: number
  size?: number
  color?: string
  /** Defaults to opening the inspector modal rendered by the provider. */
  onPress?: () => void
}

/**
 * Floating launcher pinned to the bottom right. Drag it out of the way when it
 * covers something.
 */
export const InspectorBubble = ({
  bottom = 60,
  right = 60,
  size = 30,
  color = InspectorColors.red,
  onPress,
}: InspectorBubbleProps) => {
  const position = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current
  const dragged = useRef(false)

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        /*
         * Resets the drag flag on every touch start, and must stay a *capture*
         * handler: capture negotiation runs root first, while the plain
         * `onStartShouldSetPanResponder` bubbles up from the target — the inner
         * TouchableOpacity claims the touch there, so this view is never asked.
         * `onPanResponderGrant` is no good either, it only fires once a drag is
         * already under way. Miss both and the flag stays `true` after the first
         * drag, and `onPress` below returns early on every later tap forever.
         * Returning false keeps the touch on its way to the button.
         */
        onStartShouldSetPanResponderCapture: () => {
          dragged.current = false

          return false
        },
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dx) > 4 || Math.abs(gesture.dy) > 4,
        onPanResponderGrant: () => {
          position.extractOffset()
        },
        onPanResponderMove: (event, gesture) => {
          dragged.current = true
          Animated.event([null, { dx: position.x, dy: position.y }], {
            useNativeDriver: false,
          })(event, gesture)
        },
        onPanResponderRelease: () => {
          position.flattenOffset()
        },
      }),
    [position]
  )

  return (
    <Animated.View
      style={[
        styles.container,
        { bottom, right, transform: position.getTranslateTransform() },
      ]}
      {...panResponder.panHandlers}
    >
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          if (dragged.current) {
            return
          }

          if (onPress) {
            onPress()
          } else {
            networkInspector.show()
          }
        }}
        style={[
          styles.bubble,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          },
        ]}
      >
        <Icon color={"#ffffff"} name={"bugOutline"} size={Math.round(size * 0.6)} />
      </TouchableOpacity>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 9999,
  },
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
})
