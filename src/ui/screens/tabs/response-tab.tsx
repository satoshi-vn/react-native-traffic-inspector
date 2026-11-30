// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React, { useState } from 'react'
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'

import { InspectorColors, LARGE_OUTPUT_SIZE } from '../../../core/constants'
import { HttpCall } from '../../../model/http-call'
import { formatBytes, formatDateTime } from '../../../utils/conversion-helper'
import { formatBody, getContentType } from '../../../utils/parser'
import { DetailRow } from '../../components/detail-row'
import { useInspectorTheme } from '../../theme'

const IMAGE_CONTENT_TYPE = 'image'
const VIDEO_CONTENT_TYPE = 'video'
const TEXT_CONTENT_TYPES = ['json', 'xml', 'text']

const ShowBodyButton = ({
  title,
  onPress,
}: {
  title: string
  onPress: () => void
}) => (
  <TouchableOpacity onPress={onPress} style={styles.button}>
    <Text style={styles.buttonText}>{title}</Text>
  </TouchableOpacity>
)

export const ResponseTab = ({ call }: { call: HttpCall }) => {
  const theme = useInspectorTheme()
  const [showImage, setShowImage] = useState(false)
  const [showLargeBody, setShowLargeBody] = useState(false)
  const [showUnsupportedBody, setShowUnsupportedBody] = useState(false)

  if (call.loading || !call.response) {
    return (
      <View style={styles.empty}>
        <ActivityIndicator color={InspectorColors.lightRed} />
        <Text style={[styles.awaiting, { color: theme.text }]}>
          {"Awaiting response..."}
        </Text>
      </View>
    )
  }

  const {response} = call
  const headers = response.headers ?? {}
  const headerEntries = Object.entries(headers)
  const contentType = getContentType(headers).toLowerCase()
  const bodyText = typeof response.body === 'string' ? response.body : ''
  const isImage = contentType.includes(IMAGE_CONTENT_TYPE)
  const isVideo = contentType.includes(VIDEO_CONTENT_TYPE)
  const isText = TEXT_CONTENT_TYPES.some((type) => contentType.includes(type))
  const isLargeBody = bodyText.length > LARGE_OUTPUT_SIZE

  const renderBody = () => {
    if (isImage && !showImage) {
      return (
        <View>
          <DetailRow name={"Body:"} value={"Image (not recorded)"} />
          <ShowBodyButton
            onPress={() => setShowImage(true)}
            title={"Load image"}
          />
          <Text style={[styles.warning, { color: theme.textSecondary }]}>
            {"Warning! This sends a new GET request with the same headers, " +
              "including any token. A single use link may stop working."}
          </Text>
        </View>
      )
    }

    if (isImage) {
      return (
        <View style={styles.imageContainer}>
          <Text style={[styles.bodyLabel, { color: theme.text }]}>
            {"Body: Image"}
          </Text>
          <Image
            resizeMode={"contain"}
            source={{
              uri: call.uri,
              headers: (call.request?.headers ?? {}) as Record<string, string>,
            }}
            style={styles.image}
          />
        </View>
      )
    }

    if (isVideo) {
      return (
        <Text style={[styles.bodyLabel, { color: theme.text }]}>
          {"Body: Video"}
        </Text>
      )
    }

    if (isText) {
      if (isLargeBody && !showLargeBody) {
        return (
          <View>
            <DetailRow
              name={"Body:"}
              value={`Too large to show (${bodyText.length} Bytes)`}
            />
            <ShowBodyButton
              onPress={() => setShowLargeBody(true)}
              title={"Show body"}
            />
            <Text style={[styles.warning, { color: theme.textSecondary }]}>
              {"Warning! It will take some time to render output."}
            </Text>
          </View>
        )
      }

      return (
        <DetailRow
          name={"Body:"}
          value={formatBody(response.body, getContentType(headers))}
        />
      )
    }

    if (showUnsupportedBody) {
      return (
        <DetailRow
          name={"Body:"}
          value={formatBody(response.body, getContentType(headers))}
        />
      )
    }

    return (
      <View>
        <DetailRow
          name={"Body:"}
          value={
            'Unsupported body. The inspector can render video/image/text body. ' +
            `Response has Content-Type: ${getContentType(headers)} which can't ` +
            "be handled. If you're feeling lucky you can try the button below " +
            'to render the body as text, but it may fail.'
          }
        />
        <ShowBodyButton
          onPress={() => setShowUnsupportedBody(true)}
          title={"Show unsupported body"}
        />
      </View>
    )
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <DetailRow name={"Received:"} value={formatDateTime(response.time)} />
      <DetailRow name={"Bytes received:"} value={formatBytes(response.size)} />
      <DetailRow
        name={"Status:"}
        value={response.status === -1 ? 'Error' : `${response.status}`}
      />
      <DetailRow
        name={"Headers: "}
        value={headerEntries.length > 0 ? '' : 'Headers are empty'}
      />
      {headerEntries.map(([header, value]) => (
        <DetailRow key={header} name={`   • ${header}:`} value={`${value}`} />
      ))}
      {renderBody()}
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
  awaiting: {
    marginTop: 8,
  },
  bodyLabel: {
    fontWeight: 'bold',
    paddingHorizontal: 6,
  },
  imageContainer: {
    marginTop: 8,
  },
  image: {
    width: '100%',
    height: 240,
    marginTop: 8,
  },
  button: {
    alignSelf: 'flex-start',
    backgroundColor: InspectorColors.lightRed,
    borderRadius: 4,
    marginHorizontal: 6,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  warning: {
    paddingHorizontal: 6,
  },
})
