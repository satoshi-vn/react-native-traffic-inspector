import React, { ReactNode } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

import { useInspectorTheme } from '../theme'

import { Icon, IconName } from './icon'

export const AppBarButton = ({
  name,
  onPress,
  color,
  testID,
}: {
  name: IconName
  onPress: () => void
  color?: string
  testID?: string
}) => {
  const theme = useInspectorTheme()

  return (
    <TouchableOpacity
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      onPress={onPress}
      style={styles.button}
      testID={testID}
    >
      <Icon color={color ?? theme.appBarText} name={name} size={22} />
    </TouchableOpacity>
  )
}

export const AppBar = ({
  title,
  titleComponent,
  onBack,
  actions,
  bottom,
}: {
  title?: string
  titleComponent?: ReactNode
  onBack?: () => void
  actions?: ReactNode
  bottom?: ReactNode
}) => {
  const theme = useInspectorTheme()

  return (
    <View style={[styles.container, { backgroundColor: theme.appBar }]}>
      <View style={styles.row}>
        {onBack ? (
          <AppBarButton name={"arrowBack"} onPress={onBack} testID={"inspector-back"} />
        ) : (
          <View style={styles.spacer} />
        )}
        <View style={styles.titleContainer}>
          {titleComponent ?? (
            <Text
              numberOfLines={1}
              style={[styles.title, { color: theme.appBarText }]}
            >
              {title}
            </Text>
          )}
        </View>
        {actions}
      </View>
      {bottom}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: 4,
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '500',
  },
  button: {
    padding: 10,
  },
  spacer: {
    width: 8,
  },
})
