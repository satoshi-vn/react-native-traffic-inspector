// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import { HttpCall } from '../model/http-call'

import {
  DEFAULT_MAX_CALLS_COUNT,
  DEFAULT_MAX_TOTAL_BODY_SIZE,
} from './constants'

type Listener = (calls: HttpCall[]) => void

const getBodySize = (message?: { body: unknown; size: number }): number => {
  if (!message || message.body == null) {
    return 0
  }

  return typeof message.body === 'string'
    ? message.body.length
    : Math.max(0, message.size || 0)
}

/**
 * In memory FIFO store of http calls.
 * Calls are kept immutable so React can diff them cheaply.
 */
export class CallStore {
  private calls: HttpCall[] = []

  private listeners = new Set<Listener>()

  private nextId = 1

  private maxCallsCount = DEFAULT_MAX_CALLS_COUNT

  private maxTotalBodySize = DEFAULT_MAX_TOTAL_BODY_SIZE

  setMaxCallsCount(maxCallsCount: number) {
    this.setLimits(maxCallsCount, this.maxTotalBodySize)
  }

  setLimits(maxCallsCount: number, maxTotalBodySize: number) {
    this.maxCallsCount = Math.max(1, maxCallsCount)
    this.maxTotalBodySize = maxTotalBodySize

    if (this.trim()) {
      this.notify()
    }
  }

  createId(): number {
    const id = this.nextId

    this.nextId += 1

    return id
  }

  getCalls(): HttpCall[] {
    return this.calls
  }

  getCall(id: number): HttpCall | undefined {
    return this.calls.find((call) => call.id === id)
  }

  addCall(call: HttpCall) {
    this.calls = [...this.calls, call]
    this.trim()
    this.notify()
  }

  updateCall(id: number, patch: Partial<HttpCall>) {
    let changed = false

    this.calls = this.calls.map((call) => {
      if (call.id !== id) {
        return call
      }

      changed = true

      return { ...call, ...patch }
    })

    if (changed) {
      this.trim()
      this.notify()
    }
  }

  removeCalls() {
    this.calls = []
    this.notify()
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)

    return () => {
      this.listeners.delete(listener)
    }
  }

  /** Drops the oldest calls beyond either limit, never the newest one. */
  private trim(): boolean {
    let start = this.calls.length
    let totalBodySize = 0

    while (start > 0 && this.calls.length - start < this.maxCallsCount) {
      const { request, response } = this.calls[start - 1]

      totalBodySize += getBodySize(request) + getBodySize(response)

      if (start < this.calls.length && totalBodySize > this.maxTotalBodySize) {
        break
      }

      start -= 1
    }

    if (start === 0) {
      return false
    }

    this.calls = this.calls.slice(start)

    return true
  }

  private notify() {
    this.listeners.forEach((listener) => listener(this.calls))
  }
}

export const callStore = new CallStore()
