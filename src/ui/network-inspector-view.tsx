import React, { useCallback, useEffect, useState } from 'react'
import {
  BackHandler,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native'

import { CallDetailsScreen } from './screens/call-details-screen'
import { CallsListScreen } from './screens/calls-list-screen'
import { StatsScreen } from './screens/stats-screen'
import { useInspectorTheme } from './theme'

type Route =
  | { name: 'calls' }
  | { name: 'details'; callId: number }
  | { name: 'stats' }

/**
 * Tiny stack navigator so the inspector stays independent of whichever
 * navigation library the host app uses.
 */
export const NetworkInspectorView = ({ onClose }: { onClose: () => void }) => {
  const theme = useInspectorTheme()
  const [stack, setStack] = useState<Route[]>([{ name: 'calls' }])
  const route = stack[stack.length - 1]

  const push = useCallback((next: Route) => {
    setStack((current) => [...current, next])
  }, [])

  const pop = useCallback(() => {
    setStack((current) =>
      current.length > 1 ? current.slice(0, current.length - 1) : current
    )
  }, [])

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (stack.length > 1) {
          pop()

          return true
        }

        onClose()

        return true
      }
    )

    return () => subscription.remove()
  }, [stack.length, pop, onClose])

  return (
    <View style={[styles.root, { backgroundColor: theme.appBar }]}>
      {/*
       * iOS only. On Android the first `StatusBar` to mount always calls
       * `setTranslucent`, whatever its props. That replaces the window's insets
       * listener and leaves the host app's screens shifted down after closing.
       */}
      {Platform.OS === 'ios' ? (
        <StatusBar barStyle={"light-content"} />
      ) : null}
      {/* Paints the top inset in the app bar colour, the way Material does. */}
      <SafeAreaView style={{ backgroundColor: theme.appBar }} />
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.background }]}
      >
        {route.name === 'calls' ? (
          <CallsListScreen
            onClose={onClose}
            onOpenCall={(call) => push({ name: 'details', callId: call.id })}
            onOpenStats={() => push({ name: 'stats' })}
          />
        ) : null}
        {route.name === 'details' ? (
          <CallDetailsScreen callId={route.callId} onBack={pop} />
        ) : null}
        {route.name === 'stats' ? <StatsScreen onBack={pop} /> : null}
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
})
