// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React, { useMemo, useState } from 'react'
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { InspectorColors } from '../../core/constants'
import { networkInspector } from '../../core/network-inspector'
import { useCalls } from '../../hooks/use-calls'
import { HttpCall } from '../../model/http-call'
import { SortOption } from '../../model/sort-option'
import { buildCallsLog } from '../../utils/call-log'
import { shareText } from '../../utils/share'
import { AlertDialog, DialogButton } from '../components/alert-dialog'
import { AppBar, AppBarButton } from '../components/app-bar'
import { CallListItem } from '../components/call-list-item'
import { Icon } from '../components/icon'
import { PopupMenu, PopupMenuItem } from '../components/popup-menu'
import { SortDialog } from '../components/sort-dialog'
import { useInspectorTheme } from '../theme'

const MENU_ITEMS: PopupMenuItem[] = [
  { title: 'Sort', icon: 'sort' },
  { title: 'Delete', icon: 'delete' },
  { title: 'Stats', icon: 'insertChart' },
  { title: 'Save', icon: 'save' },
]

const sortCalls = (
  calls: HttpCall[],
  sortOption: SortOption,
  ascending: boolean
): HttpCall[] => {
  const direction = ascending ? 1 : -1
  const sorted = [...calls]

  sorted.sort((first, second) => {
    switch (sortOption) {
      case 'responseTime':
        return ((first.response?.time ?? 0) - (second.response?.time ?? 0)) * direction
      case 'responseCode':
        return (
          ((first.response?.status ?? 0) - (second.response?.status ?? 0)) *
          direction
        )
      case 'responseSize':
        return ((first.response?.size ?? 0) - (second.response?.size ?? 0)) * direction
      case 'endpoint':
        return first.endpoint.localeCompare(second.endpoint) * direction
      case 'time':
      default:
        return (first.createdTime - second.createdTime) * direction
    }
  })

  return sorted
}

const EmptyState = () => {
  const theme = useInspectorTheme()

  return (
    <View style={styles.empty}>
      <Icon color={InspectorColors.orange} name={"errorOutline"} size={28} />
      <Text style={[styles.emptyTitle, { color: theme.text }]}>
        {"There are no calls to show"}
      </Text>
      <View style={styles.emptyHints}>
        <Text style={[styles.emptyHint, { color: theme.textSecondary }]}>
          {"• Check if you send any http request"}
        </Text>
        <Text style={[styles.emptyHint, { color: theme.textSecondary }]}>
          {"• Check your inspector configuration"}
        </Text>
        <Text style={[styles.emptyHint, { color: theme.textSecondary }]}>
          {"• Check search filters"}
        </Text>
      </View>
    </View>
  )
}

export const CallsListScreen = ({
  onOpenCall,
  onOpenStats,
  onClose,
}: {
  onOpenCall: (call: HttpCall) => void
  onOpenStats: () => void
  onClose: () => void
}) => {
  const theme = useInspectorTheme()
  const calls = useCalls()
  const [searchEnabled, setSearchEnabled] = useState(false)
  const [query, setQuery] = useState('')
  const [menuVisible, setMenuVisible] = useState(false)
  const [sortDialogVisible, setSortDialogVisible] = useState(false)
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false)
  const [sortOption, setSortOption] = useState<SortOption>('time')
  const [ascending, setAscending] = useState(false)

  const visibleCalls = useMemo(() => {
    const trimmed = query.trim().toLowerCase()

    const filtered = trimmed
      ? calls.filter((call) => call.endpoint.toLowerCase().includes(trimmed))
      : calls

    return sortCalls(filtered, sortOption, ascending)
  }, [calls, query, sortOption, ascending])

  const onMenuSelect = (item: PopupMenuItem) => {
    if (item.title === 'Sort') {
      setSortDialogVisible(true)
    }

    if (item.title === 'Delete') {
      setDeleteDialogVisible(true)
    }

    if (item.title === 'Stats') {
      onOpenStats()
    }

    if (item.title === 'Save') {
      // Saves through the share sheet, the portable option on RN.
      shareText(
        buildCallsLog(calls, networkInspector.config.appName),
        'Http calls',
        `http-calls-${Date.now()}.txt`
      )
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppBar
        actions={
          <>
            <AppBarButton
              name={"search"}
              onPress={() => {
                setSearchEnabled((enabled) => {
                  if (enabled) {
                    setQuery('')
                  }

                  return !enabled
                })
              }}
            />
            <AppBarButton name={"moreVert"} onPress={() => setMenuVisible(true)} />
            <AppBarButton name={"close"} onPress={onClose} />
          </>
        }
        title={networkInspector.config.title}
        titleComponent={
          searchEnabled ? (
            <TextInput
              autoFocus
              onChangeText={setQuery}
              placeholder={"Search http request..."}
              placeholderTextColor={InspectorColors.grey}
              style={[styles.search, { color: theme.appBarText }]}
              value={query}
            />
          ) : undefined
        }
      />

      {visibleCalls.length > 0 ? (
        <FlatList
          data={visibleCalls}
          keyExtractor={(call) => `${call.id}`}
          renderItem={({ item }) => (
            <CallListItem call={item} onPress={onOpenCall} />
          )}
        />
      ) : (
        <EmptyState />
      )}

      <PopupMenu
        items={MENU_ITEMS}
        onDismiss={() => setMenuVisible(false)}
        onSelect={onMenuSelect}
        visible={menuVisible}
      />

      <SortDialog
        ascending={ascending}
        onApply={(nextOption, nextAscending) => {
          setSortOption(nextOption)
          setAscending(nextAscending)
          setSortDialogVisible(false)
        }}
        onDismiss={() => setSortDialogVisible(false)}
        sortOption={sortOption}
        visible={sortDialogVisible}
      />

      <AlertDialog
        actions={
          <>
            <DialogButton
              onPress={() => setDeleteDialogVisible(false)}
              title={"No"}
            />
            <DialogButton
              onPress={() => {
                networkInspector.clear()
                setDeleteDialogVisible(false)
              }}
              title={"Yes"}
            />
          </>
        }
        message={"Do you want to delete http calls?"}
        onDismiss={() => setDeleteDialogVisible(false)}
        title={"Delete calls"}
        visible={deleteDialogVisible}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  search: {
    fontSize: 16,
    paddingVertical: 4,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    marginTop: 6,
  },
  emptyHints: {
    marginTop: 12,
  },
  emptyHint: {
    fontSize: 12,
  },
})
