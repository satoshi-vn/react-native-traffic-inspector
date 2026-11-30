// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React, { useEffect, useState } from 'react'
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native'

import { InspectorColors } from '../../core/constants'
import {
  SORT_OPTION_LABELS,
  SORT_OPTIONS,
  SortOption,
} from '../../model/sort-option'
import { useInspectorTheme } from '../theme'

import { AlertDialog, DialogButton } from './alert-dialog'

export const SortDialog = ({
  visible,
  sortOption,
  ascending,
  onDismiss,
  onApply,
}: {
  visible: boolean
  sortOption: SortOption
  ascending: boolean
  onDismiss: () => void
  onApply: (sortOption: SortOption, ascending: boolean) => void
}) => {
  const theme = useInspectorTheme()
  const [selected, setSelected] = useState(sortOption)
  const [isAscending, setIsAscending] = useState(ascending)

  useEffect(() => {
    if (visible) {
      setSelected(sortOption)
      setIsAscending(ascending)
    }
  }, [visible, sortOption, ascending])

  return (
    <AlertDialog
      actions={
        <>
          <DialogButton onPress={onDismiss} title={"Cancel"} />
          <DialogButton
            onPress={() => onApply(selected, isAscending)}
            title={"Use filter"}
          />
        </>
      }
      onDismiss={onDismiss}
      title={"Select filter"}
      visible={visible}
    >
      {SORT_OPTIONS.map((option) => (
        <TouchableOpacity
          key={option}
          onPress={() => setSelected(option)}
          style={styles.option}
        >
          <View
            style={[
              styles.radioOuter,
              {
                borderColor:
                  selected === option ? InspectorColors.lightRed : theme.divider,
              },
            ]}
          >
            {selected === option ? <View style={styles.radioInner} /> : null}
          </View>
          <Text style={[styles.optionLabel, { color: theme.text }]}>
            {SORT_OPTION_LABELS[option]}
          </Text>
        </TouchableOpacity>
      ))}

      <View style={styles.directionRow}>
        <Text style={[styles.directionLabel, { color: theme.text }]}>
          {"Descending"}
        </Text>
        <Switch
          onValueChange={setIsAscending}
          trackColor={{ false: theme.divider, true: InspectorColors.lightRed }}
          value={isAscending}
        />
        <Text style={[styles.directionLabel, { color: theme.text }]}>
          {"Ascending"}
        </Text>
      </View>
    </AlertDialog>
  )
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: InspectorColors.lightRed,
  },
  optionLabel: {
    marginLeft: 12,
    fontSize: 15,
  },
  directionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  directionLabel: {
    fontSize: 14,
  },
})
