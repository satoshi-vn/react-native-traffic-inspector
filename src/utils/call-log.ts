// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import { buildCurlCommand, HttpCall } from '../model/http-call'

import { formatBytes, formatDateTime, formatTime } from './conversion-helper'
import { formatBody, getContentType } from './parser'
import { redactCall } from './redact'
import { toDisplayString } from './to-display-string'

const encode = (value: unknown) => {
  try {
    return JSON.stringify(value, null, 2)
  } catch (exception) {
    return toDisplayString(value)
  }
}

/**
 * The text shared by the share FAB. It leaves the app, so sensitive values are
 * masked, including in the curl at the end.
 */
export const buildCallLog = (
  recordedCall: HttpCall,
  appName = 'App'
): string => {
  const call = redactCall(recordedCall)
  const lines: string[] = []

  lines.push('HTTP Inspector')
  lines.push(`App name: ${appName}`)
  lines.push(`Generated: ${new Date().toISOString()}`)
  lines.push('')
  lines.push('===========================================')
  lines.push(`Id: ${call.id}`)
  lines.push('============================================')
  lines.push('--------------------------------------------')
  lines.push('General data')
  lines.push('--------------------------------------------')
  lines.push(`Server: ${call.server}`)
  lines.push(`Method: ${call.method}`)
  lines.push(`Endpoint: ${call.endpoint}`)
  lines.push(`Client: ${call.client}`)
  lines.push(`Duration ${formatTime(call.duration)}`)
  lines.push(`Secured connection: ${call.secure}`)
  lines.push(`Completed: ${!call.loading}`)

  if (call.request) {
    lines.push('--------------------------------------------')
    lines.push('Request')
    lines.push('--------------------------------------------')
    lines.push(`Request time: ${formatDateTime(call.request.time)}`)
    lines.push(`Request content type: ${call.request.contentType}`)
    lines.push(`Request cookies: ${encode(call.request.cookies)}`)
    lines.push(`Request headers: ${encode(call.request.headers)}`)

    if (Object.keys(call.request.queryParameters).length > 0) {
      lines.push(`Request query params: ${encode(call.request.queryParameters)}`)
    }

    lines.push(`Request size: ${formatBytes(call.request.size)}`)
    lines.push(
      `Request body: ${formatBody(
        call.request.body,
        getContentType(call.request.headers)
      )}`
    )
  }

  if (call.response) {
    lines.push('--------------------------------------------')
    lines.push('Response')
    lines.push('--------------------------------------------')
    lines.push(`Response time: ${formatDateTime(call.response.time)}`)
    lines.push(`Response status: ${call.response.status}`)
    lines.push(`Response size: ${formatBytes(call.response.size)}`)
    lines.push(`Response headers: ${encode(call.response.headers)}`)
    lines.push(
      `Response body: ${formatBody(
        call.response.body,
        getContentType(call.response.headers)
      )}`
    )
  }

  if (call.error) {
    lines.push('--------------------------------------------')
    lines.push('Error')
    lines.push('--------------------------------------------')
    lines.push(`Error: ${call.error.error}`)

    if (call.error.stackTrace) {
      lines.push(`Error stacktrace: ${call.error.stackTrace}`)
    }
  }

  lines.push('--------------------------------------------')
  lines.push('Curl')
  lines.push('--------------------------------------------')
  lines.push(buildCurlCommand(call))
  lines.push('==============================================')
  lines.push('')

  return lines.join('\n')
}

export const buildCallsLog = (calls: HttpCall[], appName = 'App'): string =>
  calls.map((call) => buildCallLog(call, appName)).join('\n')
