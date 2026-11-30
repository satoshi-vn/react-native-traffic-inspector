// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React, { useMemo } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'

import { useCalls } from '../../hooks/use-calls'
import { HttpCall } from '../../model/http-call'
import { formatBytes, formatTime } from '../../utils/conversion-helper'
import { AppBar } from '../components/app-bar'
import { useInspectorTheme } from '../theme'

const StatRow = ({ label, value }: { label: string; value: string }) => {
  const theme = useInspectorTheme()

  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <Text style={[styles.value, { color: theme.text }]}>{value}</Text>
    </View>
  )
}

const countStatusIn = (calls: HttpCall[], from: number, to: number) =>
  calls.filter((call) => {
    const status = call.response?.status

    return status != null && status >= from && status < to
  }).length

const countMethod = (calls: HttpCall[], method: string) =>
  calls.filter((call) => call.method === method).length

export const StatsScreen = ({ onBack }: { onBack: () => void }) => {
  const theme = useInspectorTheme()
  const calls = useCalls()

  const stats = useMemo(() => {
    const durations = calls
      .map((call) => call.duration)
      .filter((duration) => duration > 0)

    const bytesSent = calls.reduce(
      (total, call) => total + (call.request?.size ?? 0),
      0
    )

    const bytesReceived = calls.reduce(
      (total, call) => total + (call.response?.size ?? 0),
      0
    )

    const averageTime = durations.length
      ? Math.floor(
          durations.reduce((total, duration) => total + duration, 0) /
            durations.length
        )
      : 0

    return {
      total: calls.length,
      pending: calls.filter((call) => call.loading).length,
      success: countStatusIn(calls, 200, 300),
      redirection: countStatusIn(calls, 300, 400),
      error: countStatusIn(calls, 400, 600),
      bytesSent,
      bytesReceived,
      averageTime,
      maxTime: durations.length ? Math.max(...durations) : 0,
      minTime: durations.length ? Math.min(...durations) : 0,
      secured: calls.filter((call) => call.secure).length,
      unsecured: calls.filter((call) => !call.secure).length,
    }
  }, [calls])

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppBar onBack={onBack} title={"HTTP Inspector - Stats"} />
      <ScrollView contentContainerStyle={styles.content}>
        <StatRow label={"Total requests:"} value={`${stats.total}`} />
        <StatRow label={"Pending requests:"} value={`${stats.pending}`} />
        <StatRow label={"Success requests:"} value={`${stats.success}`} />
        <StatRow label={"Redirection requests:"} value={`${stats.redirection}`} />
        <StatRow label={"Error requests:"} value={`${stats.error}`} />
        <StatRow label={"Bytes send:"} value={formatBytes(stats.bytesSent)} />
        <StatRow
          label={"Bytes received:"}
          value={formatBytes(stats.bytesReceived)}
        />
        <StatRow
          label={"Average request time:"}
          value={formatTime(stats.averageTime)}
        />
        <StatRow label={"Max request time:"} value={formatTime(stats.maxTime)} />
        <StatRow label={"Min request time:"} value={formatTime(stats.minTime)} />
        <StatRow label={"Get requests:"} value={`${countMethod(calls, 'GET')}`} />
        <StatRow label={"Post requests:"} value={`${countMethod(calls, 'POST')}`} />
        <StatRow
          label={"Delete requests:"}
          value={`${countMethod(calls, 'DELETE')}`}
        />
        <StatRow label={"Put requests:"} value={`${countMethod(calls, 'PUT')}`} />
        <StatRow
          label={"Patch requests:"}
          value={`${countMethod(calls, 'PATCH')}`}
        />
        <StatRow label={"Secured requests:"} value={`${stats.secured}`} />
        <StatRow label={"Unsecured requests:"} value={`${stats.unsecured}`} />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  label: {
    fontSize: 16,
  },
  value: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
})
