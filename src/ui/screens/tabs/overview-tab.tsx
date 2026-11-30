// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React from 'react'
import { ScrollView, StyleSheet } from 'react-native'

import { HttpCall } from '../../../model/http-call'
import {
  formatBytes,
  formatDateTime,
  formatTime,
} from '../../../utils/conversion-helper'
import { DetailRow } from '../../components/detail-row'

export const OverviewTab = ({ call }: { call: HttpCall }) => (
  <ScrollView contentContainerStyle={styles.content}>
    <DetailRow name={"Method: "} value={call.method} />
    <DetailRow name={"Server: "} value={call.server} />
    <DetailRow name={"Endpoint: "} value={call.endpoint} />
    <DetailRow name={"Started:"} value={formatDateTime(call.request?.time)} />
    <DetailRow name={"Finished:"} value={formatDateTime(call.response?.time)} />
    <DetailRow name={"Duration:"} value={formatTime(call.duration)} />
    <DetailRow name={"Bytes sent:"} value={formatBytes(call.request?.size ?? 0)} />
    <DetailRow
      name={"Bytes received:"}
      value={formatBytes(call.response?.size ?? 0)}
    />
    <DetailRow name={"Client:"} value={call.client} />
    <DetailRow name={"Secure:"} value={`${call.secure}`} />
  </ScrollView>
)

const styles = StyleSheet.create({
  content: {
    padding: 6,
  },
})
