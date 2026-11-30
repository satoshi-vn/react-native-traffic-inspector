// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React from 'react'
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'

import { InspectorColors } from '../../core/constants'
import { useInspectorTheme } from '../theme'

import { Icon, IconName } from './icon'

export type PopupMenuItem = {
  title: string
  icon: IconName
}

export const PopupMenu = ({
  visible,
  items,
  onSelect,
  onDismiss,
}: {
  visible: boolean
  items: PopupMenuItem[]
  onSelect: (item: PopupMenuItem) => void
  onDismiss: () => void
}) => {
  const theme = useInspectorTheme()

  return (
    <Modal
      transparent
      animationType={"fade"}
      onRequestClose={onDismiss}
      visible={visible}
    >
      <Pressable onPress={onDismiss} style={styles.backdrop}>
        <View style={[styles.menu, { backgroundColor: theme.dialog }]}>
          {items.map((item) => (
            <TouchableOpacity
              key={item.title}
              onPress={() => {
                onDismiss()
                onSelect(item)
              }}
              style={styles.item}
            >
              <Icon
                color={InspectorColors.lightRed}
                name={item.icon}
                size={20}
              />
              <Text style={[styles.title, { color: theme.text }]}>
                {item.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'flex-end',
    paddingTop: 56,
    paddingRight: 8,
    backgroundColor: '#00000033',
  },
  menu: {
    minWidth: 160,
    borderRadius: 4,
    paddingVertical: 8,
    elevation: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    marginLeft: 10,
    fontSize: 15,
  },
})
