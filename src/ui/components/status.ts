// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import { InspectorColors } from '../../core/constants'
import { HttpCall } from '../../model/http-call'
import { InspectorTheme } from '../theme'

export const getStatusColor = (
  call: HttpCall,
  theme: InspectorTheme
): string => {
  const status = call.response?.status

  if (status == null) {
    return theme.textSecondary
  }

  if (status === -1) {
    return InspectorColors.red
  }

  if (status < 200) {
    return theme.textSecondary
  }

  if (status < 300) {
    return InspectorColors.green
  }

  if (status < 400) {
    return InspectorColors.orange
  }

  if (status < 600) {
    return InspectorColors.red
  }

  return theme.textSecondary
}

export const getEndpointColor = (
  call: HttpCall,
  theme: InspectorTheme
): string => (call.loading ? InspectorColors.grey : getStatusColor(call, theme))
