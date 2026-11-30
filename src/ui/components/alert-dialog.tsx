import React, { ReactNode } from 'react'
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

export const DialogButton = ({
  title,
  onPress,
}: {
  title: string
  onPress: () => void
}) => (
  <TouchableOpacity onPress={onPress} style={styles.button}>
    <Text style={[styles.buttonText, { color: InspectorColors.lightRed }]}>
      {title.toUpperCase()}
    </Text>
  </TouchableOpacity>
)

export const AlertDialog = ({
  visible,
  title,
  message,
  children,
  actions,
  onDismiss,
}: {
  visible: boolean
  title: string
  message?: string
  children?: ReactNode
  actions: ReactNode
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
        <Pressable
          onPress={() => undefined}
          style={[styles.dialog, { backgroundColor: theme.dialog }]}
        >
          <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
          {message ? (
            <Text style={[styles.message, { color: theme.textSecondary }]}>
              {message}
            </Text>
          ) : null}
          {children}
          <View style={styles.actions}>{actions}</View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#00000066',
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 8,
    padding: 20,
    elevation: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  message: {
    fontSize: 14,
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginLeft: 4,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
  },
})
