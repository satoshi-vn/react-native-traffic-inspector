import { HttpCall } from '../model/http-call'

import { buildCallLog } from './call-log'
import { configureRedaction, redactCall } from './redact'

const JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.c2lnbmF0dXJl'

const createCall = (
  body: unknown,
  overrides: Partial<HttpCall> = {},
  headers: Record<string, string> = { 'Content-Type': 'application/json' }
): HttpCall => ({
  id: 1,
  createdTime: 0,
  client: 'XMLHttpRequest',
  loading: false,
  secure: true,
  method: 'POST',
  server: 'api.example.com',
  endpoint: '/v1/login',
  uri: 'https://api.example.com/v1/login',
  duration: 1,
  request: {
    time: 0,
    size: 0,
    headers,
    body,
    contentType: 'application/json',
    queryParameters: {},
    cookies: [],
  },
  ...overrides,
})

const redactBody = (body: unknown) => redactCall(createCall(body)).request?.body

describe('redactCall', () => {
  afterEach(() => configureRedaction({}))

  it.each([
    'Authorization',
    'Cookie',
    'set-cookie',
    'X-Trading-Token',
    'X-API-Key',
    'X-Firebase-AppCheck',
    'password',
    'newPassword',
    'current_password',
    'otpCode',
    'email_otp',
    'emailotp',
    'OTPCode',
    'accesstoken',
    'kycSdkToken',
    'serverSecretPart',
    'secretKey',
    'signature',
    'identityNumber',
    'idNumber',
  ])('masks %s in headers, bodies and the query', (name) => {
    const call = createCall(
      JSON.stringify({ nested: [{ [name]: 'leak-me' }] }),
      {
        uri: `https://api.example.com/v1?a=1&${name}=leak-me#${name}=leak-me`,
        response: {
          time: 0,
          status: 200,
          size: 0,
          headers: { [name]: 'leak-me' },
          body: { [name]: { deep: 'leak-me' } },
        },
      },
      { [name]: 'leak-me' }
    )

    call.request!.queryParameters = { [name]: 'leak-me' }
    call.request!.formDataFields = [{ name, value: 'leak-me' }]

    expect(JSON.stringify(redactCall(call))).not.toContain('leak-me')
    expect(buildCallLog(call)).not.toContain('leak-me')
    // The recorded call keeps everything, for the screens and the curl button.
    expect(call.request?.headers[name]).toBe('leak-me')
  })

  it.each(['shipping', 'author', 'option', 'symbol', 'footprints', 'opinion'])(
    'keeps %s',
    (name) => {
      expect(redactBody({ [name]: 'value' })).toEqual({ [name]: 'value' })
    }
  )

  it('keeps flags, and the exact text of json with nothing to mask', () => {
    const body = '{ "hasPassword": true,  "id": 12345678901234567890 }'

    expect(redactBody(body)).toBe(body)
  })

  it('masks numbers and json nested in a string', () => {
    expect(redactBody('{"otp":123456}')).toBe('{"otp":"***"}')
    expect(
      redactBody(JSON.stringify({ data: JSON.stringify({ pin: '9999' }) }))
    ).not.toContain('9999')
  })

  it('masks form bodies whatever their value holds', () => {
    expect(redactBody('user=an&password=a b"c\'<d&x=1')).toBe(
      'user=an&password=***&x=1'
    )
    expect(redactBody('new%5Fpassword=abc&x=1')).toBe(
      'new%5Fpassword=***&x=1'
    )
  })

  it('masks json that cannot be parsed, and xml', () => {
    expect(redactBody('{"a":1,"password":"leak\\"me","b"')).not.toMatch(
      /leak|me/
    )
    expect(redactBody('{"a":1,"password":"leak')).not.toContain('leak')
    expect(
      redactBody('<r><Password type="x">leak</Password><a>1</a></r>')
    ).toBe('<r><Password type="x">***</Password><a>1</a></r>')
  })

  it('masks tokens and url credentials found in any text', () => {
    const { request, error, server, uri } = redactCall(
      createCall(`failed for ${JWT}`, {
        server: 'user:leak@api.example.com',
        uri: 'https://user:leak@api.example.com/v1',
        error: {
          error: 'Bearer abcdefghijklmnopqrstuvwxyz rejected',
          stackTrace: 'at https://api.example.com/?access_token=leak',
        },
      })
    )

    expect(request?.body).toBe('failed for ***')
    expect(error?.error).toBe('Bearer *** rejected')
    expect(JSON.stringify([error, server, uri])).not.toContain('leak')
  })

  it('masks configured names and can be turned off', () => {
    configureRedaction({ redactedFields: ['front-image'] })
    expect(redactBody({ frontImage: 'base64' })).toEqual({ frontImage: '***' })

    configureRedaction({ redactExports: false })
    expect(redactBody({ password: 'abc' })).toEqual({ password: 'abc' })
  })

  it('never falls back to the original when masking fails', () => {
    const body: Record<string, unknown> = { password: 'leak-me' }

    body.self = body

    expect(redactBody(body)).toBe('[Not exported: redaction failed]')
  })

  it('handles large base64 bodies quickly and keeps them whole', () => {
    const image = 'eyJhbGciOiJIUzI1NiJ9abcd/+'.repeat(200000)
    const body = JSON.stringify({ front: image, back: image })
    const startedAt = Date.now()

    expect(redactBody(body) === body).toBe(true)
    expect(typeof redactBody(body.slice(0, -10))).toBe('string')
    expect(Date.now() - startedAt).toBeLessThan(5000)
  })
})
