// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'

import { HttpCall } from '../../../model/http-call'
import { DetailRow } from '../../components/detail-row'
import { useInspectorTheme } from '../../theme'

export const ErrorTab = ({ call }: { call: HttpCall }) => {
  const theme = useInspectorTheme()

  if (!call.error) {
    return (
      <View style={styles.empty}>
        <Text style={{ color: theme.textSecondary }}>
          {"Nothing to display here"}
        </Text>
      </View>
    )
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <DetailRow name={"Error:"} value={call.error.error || 'Error is empty'} />
      {call.error.stackTrace ? (
        <DetailRow name={"Stacktrace:"} value={call.error.stackTrace} />
      ) : null}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: {
    padding: 6,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
