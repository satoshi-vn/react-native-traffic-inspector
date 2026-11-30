// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React, { useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

import { InspectorColors } from '../../core/constants'
import { networkInspector } from '../../core/network-inspector'
import { useCall } from '../../hooks/use-calls'
import { buildCurlCommand } from '../../model/http-call'
import { buildCallLog } from '../../utils/call-log'
import { copyAndShare, shareText } from '../../utils/share'
import { AppBar } from '../components/app-bar'
import { Icon, IconName } from '../components/icon'
import { useInspectorTheme } from '../theme'

import { ErrorTab } from './tabs/error-tab'
import { OverviewTab } from './tabs/overview-tab'
import { RequestTab } from './tabs/request-tab'
import { ResponseTab } from './tabs/response-tab'

const TABS: { title: string; icon: IconName }[] = [
  { title: 'Overview', icon: 'infoOutline' },
  { title: 'Request', icon: 'arrowUpward' },
  { title: 'Response', icon: 'arrowDownward' },
  { title: 'Error', icon: 'warning' },
]

export const CallDetailsScreen = ({
  callId,
  onBack,
}: {
  callId: number
  onBack: () => void
}) => {
  const theme = useInspectorTheme()
  const call = useCall(callId)
  const [tabIndex, setTabIndex] = useState(0)

  if (!call) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <AppBar onBack={onBack} title={"HTTP Call Details"} />
        <View style={styles.failed}>
          <Text style={{ color: theme.text }}>{"Failed to load data"}</Text>
        </View>
      </View>
    )
  }

  const onShareCurl = () => {
    copyAndShare(buildCurlCommand(call), {
      label: 'Curl',
      subject: 'Request Details',
      fileName: `curl-${call.id}.txt`,
    })
  }

  const onShareLog = () => {
    shareText(
      buildCallLog(call, networkInspector.config.appName),
      'Request Details',
      `request-${call.id}.txt`
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppBar
        bottom={
          <View style={styles.tabBar}>
            {TABS.map((tab, index) => (
              <TouchableOpacity
                key={tab.title}
                onPress={() => setTabIndex(index)}
                style={styles.tab}
              >
                <Icon color={theme.appBarText} name={tab.icon} size={20} />
                <Text style={[styles.tabTitle, { color: theme.appBarText }]}>
                  {tab.title}
                </Text>
                <View
                  style={[
                    styles.indicator,
                    {
                      backgroundColor:
                        index === tabIndex
                          ? InspectorColors.lightRed
                          : 'transparent',
                    },
                  ]}
                />
              </TouchableOpacity>
            ))}
          </View>
        }
        onBack={onBack}
        title={"HTTP Call Details"}
      />

      <View style={styles.body}>
        {tabIndex === 0 ? <OverviewTab call={call} /> : null}
        {tabIndex === 1 ? <RequestTab call={call} /> : null}
        {tabIndex === 2 ? <ResponseTab call={call} /> : null}
        {tabIndex === 3 ? <ErrorTab call={call} /> : null}
      </View>

      <View style={styles.fabColumn}>
        <TouchableOpacity onPress={onShareCurl} style={styles.fab}>
          <Text style={styles.fabLabel}>{"Curl"}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onShareLog} style={styles.fab}>
          <Icon color={"#ffffff"} name={"share"} size={22} />
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  failed: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 6,
  },
  tabTitle: {
    fontSize: 12,
    marginTop: 2,
  },
  indicator: {
    height: 2,
    alignSelf: 'stretch',
    marginTop: 6,
  },
  fabColumn: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    alignItems: 'center',
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: InspectorColors.lightRed,
    elevation: 6,
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  fabLabel: {
    color: '#ffffff',
    fontWeight: '600',
  },
})
