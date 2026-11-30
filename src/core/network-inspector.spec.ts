import { buildCurlCommand, HttpCall } from '../model/http-call'
import { clearSharedFiles } from '../utils/share'

import { CallStore, callStore } from './call-store'
import { networkInspector } from './network-inspector'

jest.mock('../utils/share', () => ({
  clearSharedFiles: jest.fn(() => Promise.resolve()),
}))

class FakeXhr {
  readyState = 0

  // eslint-disable-next-line class-methods-use-this
  open() {
    return undefined
  }

  // eslint-disable-next-line class-methods-use-this
  setRequestHeader() {
    return undefined
  }

  // eslint-disable-next-line class-methods-use-this
  send() {
    return undefined
  }
}

const globals = globalThis as unknown as {
  XMLHttpRequest: unknown
  __DEV__?: boolean
}

const send = (path: string, body?: unknown, contentType?: string) => {
  const xhr = new XMLHttpRequest()

  xhr.open('POST', `https://api.example.com${path}`)

  if (contentType) {
    xhr.setRequestHeader('Content-Type', contentType)
  }

  xhr.send(body as string)
}

const recorded = () => callStore.getCalls().map((call) => call.endpoint)

describe('network inspector', () => {
  const { XMLHttpRequest: originalXhr, __DEV__: originalDev } = globals

  beforeEach(() => {
    class Xhr extends FakeXhr {}

    globals.XMLHttpRequest = Xhr
    callStore.removeCalls()
    networkInspector.config = {
      ...networkInspector.config,
      enabled: undefined,
      ignoredPatterns: undefined,
      ignoredContentTypes: undefined,
    }
    jest.clearAllMocks()
  })

  afterEach(() => {
    networkInspector.stop()
    globals.XMLHttpRequest = originalXhr
    globals.__DEV__ = originalDev
  })

  it('records nothing outside dev builds unless enabled', () => {
    globals.__DEV__ = false
    expect(networkInspector.start()).toBe(false)
    send('/orders')
    expect(recorded()).toEqual([])

    expect(networkInspector.start({ enabled: true })).toBe(true)
    send('/orders')
    expect(recorded()).toEqual(['/orders'])
  })

  it('deletes shared files when it starts and when calls are deleted', () => {
    globals.__DEV__ = true
    networkInspector.start()
    expect(clearSharedFiles).toHaveBeenCalledTimes(1)

    networkInspector.clear()
    expect(clearSharedFiles).toHaveBeenCalledTimes(2)
  })

  it('applies new filters while recording and keeps them afterwards', () => {
    networkInspector.start({ enabled: true })
    send('/kyc')
    networkInspector.start({ ignoredPatterns: [/kyc/] })
    send('/kyc')
    networkInspector.start()
    send('/kyc')
    networkInspector.stop()
    networkInspector.start()
    send('/kyc')

    expect(recorded()).toEqual(['/kyc'])
  })

  it.each([/kyc/g, /https:.*kyc/y])('ignores every match of %s', (pattern) => {
    networkInspector.start({ enabled: true, ignoredPatterns: [pattern] })
    send('/kyc')
    send('/kyc')
    send('/kyc')

    expect(recorded()).toEqual([])
  })

  it('applies ignored content types to request bodies and form data', () => {
    networkInspector.start({
      enabled: true,
      ignoredContentTypes: /json|multipart/g,
    })
    send('/json', '{"a":"leak-me"}', 'application/json')
    send('/form', { _parts: [['a', 'leak-me']] })
    send('/text', 'kept', 'text/plain')

    const calls = callStore.getCalls()

    expect(JSON.stringify(calls)).not.toContain('leak-me')
    expect(calls[2].request?.body).toBe('kept')
  })
})

describe('call store limits', () => {
  const createCall = (id: number, length: number) =>
    ({ id, request: { body: 'a'.repeat(length), size: length } }) as HttpCall

  const getIds = (store: CallStore) => store.getCalls().map(({ id }) => id)

  it('drops the oldest calls beyond the body limit, never the newest', () => {
    const store = new CallStore()

    store.setLimits(10, 100)
    store.addCall(createCall(1, 60))
    store.addCall(createCall(2, 40))
    expect(getIds(store)).toEqual([1, 2])

    store.addCall(createCall(3, 1))
    expect(getIds(store)).toEqual([2, 3])

    store.addCall(createCall(4, 500))
    expect(getIds(store)).toEqual([4])
  })

  it('also counts a body that arrives after the call', () => {
    const store = new CallStore()

    store.setLimits(10, 100)
    store.addCall(createCall(1, 60))
    store.addCall(createCall(2, 0))
    store.updateCall(2, {
      response: { body: 'a'.repeat(50) } as HttpCall['response'],
    })

    expect(getIds(store)).toEqual([2])
  })

  it('still limits the number of calls', () => {
    const store = new CallStore()

    store.setMaxCallsCount(2)
    ;[1, 2, 3].forEach((id) => store.addCall(createCall(id, 0)))

    expect(getIds(store)).toEqual([2, 3])
  })
})

it('quotes an unusual method in the curl command', () => {
  const call = { method: 'GET; id', uri: 'https://a.b' } as HttpCall

  expect(buildCurlCommand(call)).toBe("curl -X 'GET; id' 'https://a.b'")
})
