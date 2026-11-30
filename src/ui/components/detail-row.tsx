// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { useInspectorTheme } from '../theme'

export const DetailRow = ({ name, value }: { name: string; value: string }) => {
  const theme = useInspectorTheme()

  return (
    <View style={styles.row}>
      <Text style={[styles.name, { color: theme.text }]}>{name}</Text>
      <Text selectable style={[styles.value, { color: theme.text }]}>
        {value}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  name: {
    fontWeight: 'bold',
    marginRight: 5,
  },
  value: {
    flex: 1,
  },
})
