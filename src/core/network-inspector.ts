// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import { HttpCall, parseUri } from '../model/http-call'
import { InspectorThemeName } from '../ui/theme'
import { isDevBuild } from '../utils/is-dev-build'
import { configureRedaction, RedactionOptions } from '../utils/redact'
import { clearSharedFiles } from '../utils/share'

import { callStore } from './call-store'
import {
  DEFAULT_MAX_CALLS_COUNT,
  DEFAULT_MAX_TOTAL_BODY_SIZE,
} from './constants'
import {
  InterceptorOptions,
  isNetworkLoggingStarted,
  setInterceptorOptions,
  startNetworkLogging,
  stopNetworkLogging,
} from './xhr-interceptor'

export type NetworkInspectorConfig = InterceptorOptions & RedactionOptions & {
  /** Defaults to `__DEV__`. Pass `true` to allow it in a release build. */
  enabled?: boolean
  /** Number of calls kept in memory before the oldest ones are dropped. */
  maxCallsCount?: number
  /**
   * Rough limit, in characters, for all recorded bodies together. The oldest
   * calls are dropped beyond it; the newest one is always kept.
   */
  maxTotalBodySize?: number
  /** Shown in the app bar and in exported logs. */
  title?: string
  appName?: string
  /** `'light'` (default) or `'dark'`. */
  theme?: InspectorThemeName
}

type VisibilityListener = (visible: boolean) => void

type ResolvedConfig = NetworkInspectorConfig &
  Required<
    Pick<
      NetworkInspectorConfig,
      'maxCallsCount' | 'maxTotalBodySize' | 'title' | 'appName' | 'theme'
    >
  >

const DEFAULT_CONFIG: ResolvedConfig = {
  maxCallsCount: DEFAULT_MAX_CALLS_COUNT,
  maxTotalBodySize: DEFAULT_MAX_TOTAL_BODY_SIZE,
  title: 'Network Inspector',
  appName: 'App',
  theme: 'light',
}

// The facade intentionally exposes module level helpers as methods so the
// public API is a single object.
/* eslint-disable class-methods-use-this */
class NetworkInspectorApi {
  private visible = false

  private visibilityListeners = new Set<VisibilityListener>()

  config: ResolvedConfig = { ...DEFAULT_CONFIG }

  configure(config: NetworkInspectorConfig = {}) {
    this.config = { ...this.config, ...config }
    callStore.setLimits(this.config.maxCallsCount, this.config.maxTotalBodySize)
    configureRedaction(this.config)
    setInterceptorOptions(this.config)
  }

  /**
   * Begins recording http calls. Safe to call more than once: options left out
   * keep their value. Returns `false`, and records nothing, when not enabled.
   */
  start(config: NetworkInspectorConfig = {}): boolean {
    this.configure(config)

    if (!(this.config.enabled ?? isDevBuild())) {
      return false
    }

    // Files a previous run was closed too early to delete.
    clearSharedFiles().catch(() => undefined)
    startNetworkLogging(this.config)

    return true
  }

  stop() {
    stopNetworkLogging()
  }

  isStarted() {
    return isNetworkLoggingStarted()
  }

  show() {
    this.setVisible(true)
  }

  hide() {
    this.setVisible(false)
  }

  toggle() {
    this.setVisible(!this.visible)
  }

  isVisible() {
    return this.visible
  }

  subscribeVisibility(listener: VisibilityListener): () => void {
    this.visibilityListeners.add(listener)

    return () => {
      this.visibilityListeners.delete(listener)
    }
  }

  getCalls(): HttpCall[] {
    return callStore.getCalls()
  }

  subscribe(listener: (calls: HttpCall[]) => void) {
    return callStore.subscribe(listener)
  }

  clear() {
    callStore.removeCalls()
    clearSharedFiles().catch(() => undefined)
  }

  /**
   * Records a call from a client the XHR interceptor cannot see (native
   * networking, websockets, GraphQL transports…).
   */
  addHttpCall(
    call: Omit<HttpCall, 'id' | 'createdTime' | 'server' | 'endpoint' | 'secure'> &
      Partial<Pick<HttpCall, 'server' | 'endpoint' | 'secure'>>
  ): number {
    const parsed = parseUri(call.uri)
    const id = callStore.createId()

    callStore.addCall({
      ...call,
      id,
      createdTime: Date.now(),
      server: call.server ?? parsed.server,
      endpoint: call.endpoint ?? parsed.endpoint,
      secure: call.secure ?? parsed.secure,
    })

    return id
  }

  private setVisible(visible: boolean) {
    if (this.visible === visible) {
      return
    }

    this.visible = visible
    this.visibilityListeners.forEach((listener) => listener(visible))
  }
}

export const networkInspector = new NetworkInspectorApi()
