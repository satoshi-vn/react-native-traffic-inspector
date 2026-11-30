// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React from 'react'
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'

import { InspectorColors } from '../../core/constants'
import { getStatusLabel, HttpCall } from '../../model/http-call'
import {
  formatBytes,
  formatTime,
  formatTimestamp,
} from '../../utils/conversion-helper'
import { useInspectorTheme } from '../theme'

import { Icon } from './icon'
import { getEndpointColor, getStatusColor } from './status'

export const CallListItem = ({
  call,
  onPress,
}: {
  call: HttpCall
  onPress: (call: HttpCall) => void
}) => {
  const theme = useInspectorTheme()
  const endpointColor = getEndpointColor(call, theme)

  return (
    <TouchableOpacity activeOpacity={0.6} onPress={() => onPress(call)}>
      <View style={styles.container}>
        <View style={styles.main}>
          <View style={styles.methodRow}>
            <Text style={[styles.method, { color: endpointColor }]}>
              {call.method}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.endpoint, { color: endpointColor }]}
            >
              {call.endpoint}
            </Text>
          </View>

          <View style={styles.serverRow}>
            <Icon
              color={call.secure ? InspectorColors.green : InspectorColors.red}
              name={call.secure ? 'lockOutline' : 'lockOpen'}
              size={12}
            />
            <Text
              numberOfLines={1}
              style={[styles.server, { color: theme.text }]}
            >
              {call.server}
            </Text>
          </View>

          <View style={styles.statsRow}>
            <Text style={[styles.stat, { color: theme.text }]}>
              {formatTimestamp(call.request?.time ?? call.createdTime)}
            </Text>
            <Text style={[styles.stat, { color: theme.text }]}>
              {formatTime(call.duration)}
            </Text>
            <Text style={[styles.stat, styles.statLast, { color: theme.text }]}>
              {`${formatBytes(call.request?.size ?? 0)} / ${formatBytes(
                call.response?.size ?? 0
              )}`}
            </Text>
          </View>
        </View>

        <View style={styles.statusColumn}>
          {call.loading ? (
            <ActivityIndicator
              color={InspectorColors.lightRed}
              size={"small"}
              style={styles.spinner}
            />
          ) : null}
          <Text style={[styles.status, { color: getStatusColor(call, theme) }]}>
            {getStatusLabel(call)}
          </Text>
        </View>
      </View>
      <View style={[styles.divider, { backgroundColor: InspectorColors.grey }]} />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 8,
  },
  main: {
    flex: 1,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  method: {
    fontSize: 16,
    marginRight: 10,
  },
  endpoint: {
    flex: 1,
    fontSize: 16,
  },
  serverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  server: {
    flex: 1,
    fontSize: 14,
    marginLeft: 3,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  stat: {
    flex: 1,
    fontSize: 12,
  },
  statLast: {
    textAlign: 'right',
  },
  statusColumn: {
    width: 50,
    alignItems: 'center',
  },
  spinner: {
    marginBottom: 4,
  },
  status: {
    fontSize: 16,
  },
  divider: {
    height: 1,
  },
})
