import React, { ReactNode, useEffect, useState } from 'react'
import { Modal } from 'react-native'

import {
  networkInspector,
  NetworkInspectorConfig,
} from '../core/network-inspector'
import { useInspectorVisible } from '../hooks/use-calls'
import { isDevBuild } from '../utils/is-dev-build'

import { InspectorBubble } from './inspector-bubble'
import { NetworkInspectorView } from './network-inspector-view'
import { InspectorThemeProvider } from './theme'

export type NetworkInspectorProviderProps = {
  children: ReactNode
  /**
   * Defaults to `__DEV__`, so release builds neither record nor show anything.
   * The code is still bundled unless its `require` sits in `if (__DEV__)`.
   */
  enabled?: boolean
  /** Set to false to hide the floating launcher and open it yourself. */
  showBubble?: boolean
  config?: Omit<NetworkInspectorConfig, 'enabled'>
}

/**
 * Wrap the app root with this. It starts the interceptor, renders the
 * floating launcher and hosts the inspector in a full screen modal.
 */
export const NetworkInspectorProvider = ({
  children,
  enabled = isDevBuild(),
  showBubble = true,
  config,
}: NetworkInspectorProviderProps): ReactNode => {
  const visible = useInspectorVisible()
  const [started, setStarted] = useState(false)

  useEffect(() => {
    if (!enabled) {
      return undefined
    }

    networkInspector.start({ ...config, enabled: true })
    setStarted(true)

    return () => {
      networkInspector.stop()
      setStarted(false)
    }
    // The config object is read once at startup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled])

  if (!enabled) {
    return children
  }

  return (
    <>
      {children}
      {showBubble && started ? <InspectorBubble /> : null}
      <Modal
        animationType={"slide"}
        onRequestClose={() => networkInspector.hide()}
        presentationStyle={"fullScreen"}
        supportedOrientations={['portrait', 'landscape']}
        visible={visible}
      >
        <InspectorThemeProvider theme={networkInspector.config.theme}>
          <NetworkInspectorView onClose={() => networkInspector.hide()} />
        </InspectorThemeProvider>
      </Modal>
    </>
  )
}
