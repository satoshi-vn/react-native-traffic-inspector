import { useCallback, useSyncExternalStore } from 'react'

import { callStore } from '../core/call-store'
import { networkInspector } from '../core/network-inspector'
import { HttpCall } from '../model/http-call'

export const useCalls = (): HttpCall[] =>
  useSyncExternalStore(
    useCallback((listener: () => void) => callStore.subscribe(listener), []),
    useCallback(() => callStore.getCalls(), [])
  )

export const useCall = (id: number): HttpCall | undefined =>
  useSyncExternalStore(
    useCallback((listener: () => void) => callStore.subscribe(listener), []),
    useCallback(() => callStore.getCall(id), [id])
  )

export const useInspectorVisible = (): boolean =>
  useSyncExternalStore(
    useCallback(
      (listener: () => void) =>
        networkInspector.subscribeVisibility(() => listener()),
      []
    ),
    useCallback(() => networkInspector.isVisible(), [])
  )
