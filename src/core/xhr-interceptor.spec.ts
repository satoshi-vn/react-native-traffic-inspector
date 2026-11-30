import { buildCurlCommand, parseUri } from '../model/http-call'
import { formatBytes, formatTime } from '../utils/conversion-helper'

import { callStore } from './call-store'
import { startNetworkLogging, stopNetworkLogging } from './xhr-interceptor'

type Listener = () => void

class FakeXhr {
  readyState = 0

  status = 0

  responseText = ''

  responseType = ''

  response: unknown = undefined

  private listeners: Record<string, Listener[]> = {}

  private rawHeaders = ''

  // eslint-disable-next-line @typescript-eslint/no-unused-vars, class-methods-use-this
  open(_method: string, _url: string) {
    this.readyState = 1
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars, class-methods-use-this
  setRequestHeader(_header: string, _value: string) {
    // The interceptor records headers before delegating here.
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars, class-methods-use-this
  send(_body?: unknown) {
    this.readyState = 2
  }

  addEventListener(type: string, listener: Listener) {
    this.listeners[type] = [...(this.listeners[type] ?? []), listener]
  }

  getAllResponseHeaders() {
    return this.rawHeaders
  }

  /** Test helper: simulates the server replying. */
  respond(status: number, headers: string, body: string) {
    this.status = status
    this.rawHeaders = headers
    this.responseText = body
    this.readyState = 4
    this.listeners.readystatechange?.forEach((listener) => listener())
  }

  /** Test helper: simulates a transport failure. */
  fail() {
    this.listeners.error?.forEach((listener) => listener())
  }
}

const globalWithXhr = global as unknown as {
  XMLHttpRequest: unknown
}

describe('xhr interceptor', () => {
  let originalXhr: unknown

  beforeEach(() => {
    originalXhr = globalWithXhr.XMLHttpRequest
    globalWithXhr.XMLHttpRequest = FakeXhr
    callStore.removeCalls()
    startNetworkLogging()
  })

  afterEach(() => {
    stopNetworkLogging()
    globalWithXhr.XMLHttpRequest = originalXhr
  })

  it('records a successful call with request and response details', () => {
    const xhr = new FakeXhr() as unknown as XMLHttpRequest & FakeXhr

    xhr.open('get', 'https://api.example.com/v1/orders?limit=10')
    xhr.setRequestHeader('Content-Type', 'application/json')
    xhr.send(JSON.stringify({ symbol: 'BTC' }))

    const [pending] = callStore.getCalls()

    expect(pending.loading).toBe(true)
    expect(pending.method).toBe('GET')
    expect(pending.server).toBe('api.example.com')
    expect(pending.endpoint).toBe('/v1/orders')
    expect(pending.secure).toBe(true)
    expect(pending.request?.queryParameters).toEqual({ limit: '10' })
    expect(pending.request?.contentType).toBe('application/json')

    xhr.respond(
      200,
      'content-type: application/json\r\ncontent-length: 17',
      '{"result":"ok"}'
    )

    const [finished] = callStore.getCalls()

    expect(finished.loading).toBe(false)
    expect(finished.response?.status).toBe(200)
    expect(finished.response?.size).toBe(17)
    expect(finished.response?.body).toBe('{"result":"ok"}')
    expect(finished.response?.headers['content-type']).toBe('application/json')
  })

  describe('blob responses (fetch)', () => {
    const globalWithReader = global as unknown as { FileReader: unknown }
    let originalReader: unknown
    let pendingReads: (() => void)[] = []
    let charsets: string[] = []

    class FakeFileReader {
      result: string | null = null

      onload: (() => void) | null = null

      readAsText(blob: { text: string }, charset: string) {
        charsets.push(charset)
        pendingReads.push(() => {
          this.result = blob.text
          this.onload?.()
        })
      }
    }

    const fetchBlob = (contentType: string, text: string, status = 200) => {
      const xhr = new FakeXhr() as unknown as XMLHttpRequest & FakeXhr

      xhr.open('GET', 'https://api.example.com/v1/blob')
      ;(xhr as FakeXhr).responseType = 'blob'
      ;(xhr as FakeXhr).response = { size: text.length, text }
      xhr.send()
      xhr.respond(status, contentType ? `content-type: ${contentType}` : '', '')
    }

    beforeEach(() => {
      originalReader = globalWithReader.FileReader
      globalWithReader.FileReader = FakeFileReader
      pendingReads = []
      charsets = []
    })

    afterEach(() => {
      globalWithReader.FileReader = originalReader
    })

    it.each([
      'application/json; charset=utf-8',
      'application/problem+json',
      'text/html',
      'application/xml',
    ])('reads the text of a %s blob', (contentType) => {
      fetchBlob(contentType, '{"result":"ok"}')

      expect(callStore.getCalls()[0].loading).toBe(false)

      pendingReads.forEach((read) => read())

      const [call] = callStore.getCalls()

      expect(call.response?.body).toBe('{"result":"ok"}')
      expect(call.response?.size).toBe(15)
      expect(call.response?.status).toBe(200)
      expect(charsets).toEqual(['utf-8'])
    })

    it.each([
      'image/png',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ])('keeps the placeholder for a %s blob', (contentType) => {
      fetchBlob(contentType, 'binary')

      expect(pendingReads).toHaveLength(0)
      expect(callStore.getCalls()[0].response?.body).toBe(
        `[Binary body of type ${contentType}]`
      )
      expect(callStore.getCalls()[0].response?.size).toBe(6)
    })

    it('records an empty blob as an empty body', () => {
      fetchBlob('', '', 204)

      expect(pendingReads).toHaveLength(0)
      expect(callStore.getCalls()[0].response?.body).toBeNull()
      expect(callStore.getCalls()[0].response?.size).toBe(0)
    })

    it('does not bring back a call deleted while its body was read', () => {
      fetchBlob('application/json', '{}')
      callStore.removeCalls()
      pendingReads.forEach((read) => read())

      expect(callStore.getCalls()).toHaveLength(0)
    })
  })

  it('marks transport failures with status -1', () => {
    const xhr = new FakeXhr() as unknown as XMLHttpRequest & FakeXhr

    xhr.open('POST', 'http://api.example.com/v1/orders')
    xhr.send('{}')
    xhr.fail()

    const [call] = callStore.getCalls()

    expect(call.secure).toBe(false)
    expect(call.loading).toBe(false)
    expect(call.response?.status).toBe(-1)
    expect(call.error?.error).toBe('Network error')
  })

  it('skips metro and dev tooling traffic', () => {
    const xhr = new FakeXhr() as unknown as XMLHttpRequest & FakeXhr

    xhr.open('POST', 'http://localhost:8081/symbolicate')
    xhr.send('{}')

    expect(callStore.getCalls()).toHaveLength(0)
  })

  it('stops recording once logging is stopped', () => {
    stopNetworkLogging()

    const xhr = new FakeXhr() as unknown as XMLHttpRequest & FakeXhr

    xhr.open('GET', 'https://api.example.com/ping')
    xhr.send()

    expect(callStore.getCalls()).toHaveLength(0)
  })
})

describe('helpers', () => {
  it('formats bytes', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2500)).toBe('2.50 kB')
    expect(formatBytes(2500000)).toBe('2.50 MB')
  })

  it('formats durations', () => {
    expect(formatTime(340)).toBe('340 ms')
    expect(formatTime(2500)).toBe('2.50 s')
    expect(formatTime(61500)).toBe('1 min 1 s 500 ms')
  })

  it('splits a url into server and endpoint', () => {
    expect(parseUri('https://api.example.com/v1/orders?a=1&b=2')).toEqual({
      server: 'api.example.com',
      endpoint: '/v1/orders',
      secure: true,
      queryParameters: { a: '1', b: '2' },
    })
  })

  it('builds a curl command', () => {
    const curl = buildCurlCommand({
      id: 1,
      createdTime: 0,
      client: 'XMLHttpRequest',
      loading: false,
      secure: true,
      method: 'POST',
      endpoint: '/v1/orders',
      server: 'api.example.com',
      uri: 'https://api.example.com/v1/orders',
      duration: 10,
      request: {
        time: 0,
        size: 2,
        headers: { 'Content-Type': 'application/json' },
        body: '{"symbol":"BTC"}',
        contentType: 'application/json',
        queryParameters: {},
        cookies: [],
      },
    })

    expect(curl).toBe(
      "curl -X POST -H 'Content-Type: application/json' " +
        '--data-raw \'{"symbol":"BTC"}\' ' +
        "'https://api.example.com/v1/orders'"
    )
  })

  it('pipes a large curl body through stdin', () => {
    const buildWithBody = (body: string) =>
      buildCurlCommand({
        id: 1,
        createdTime: 0,
        client: 'XMLHttpRequest',
        loading: false,
        secure: true,
        method: 'POST',
        endpoint: '/kyc',
        server: 'api.example.com',
        uri: 'https://api.example.com/kyc',
        duration: 10,
        request: {
          time: 0,
          size: body.length,
          headers: {},
          body,
          contentType: 'application/json',
          queryParameters: {},
          cookies: [],
        },
      })

    const limit = 'A'.repeat(100000)

    expect(buildWithBody(limit)).toBe(
      `curl -X POST --data-raw '${limit}' 'https://api.example.com/kyc'`
    )
    expect(buildWithBody(`${limit}'`)).toBe(
      `printf %s '${limit}'\\''' | ` +
        "curl -X POST --data-binary @- 'https://api.example.com/kyc'"
    )
    // The limits are in bytes, not characters.
    expect(buildWithBody('ệ'.repeat(40000))).toContain('--data-binary @-')
  })
})
