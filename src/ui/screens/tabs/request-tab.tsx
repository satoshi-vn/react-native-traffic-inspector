// Modified from third-party work. See THIRD_PARTY_NOTICES.md.

import React from 'react'
import { ScrollView, StyleSheet } from 'react-native'

import { HttpCall } from '../../../model/http-call'
import {
  formatBytes,
  formatDateTime,
} from '../../../utils/conversion-helper'
import { formatBody, getContentType } from '../../../utils/parser'
import { DetailRow } from '../../components/detail-row'

export const RequestTab = ({ call }: { call: HttpCall }) => {
  const {request} = call

  if (!request) {
    return null
  }

  const headers = request.headers ?? {}
  const headerEntries = Object.entries(headers)
  const queryEntries = Object.entries(request.queryParameters ?? {})

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <DetailRow name={"Started:"} value={formatDateTime(request.time)} />
      <DetailRow name={"Bytes sent:"} value={formatBytes(request.size)} />
      <DetailRow name={"Content type:"} value={getContentType(headers)} />
      <DetailRow
        name={"Body:"}
        value={
          request.body == null
            ? 'Body is empty'
            : formatBody(request.body, getContentType(headers))
        }
      />

      {request.formDataFields?.length ? (
        <>
          <DetailRow name={"Form data fields: "} value={""} />
          {request.formDataFields.map((field) => (
            <DetailRow
              key={field.name}
              name={`   • ${field.name}:`}
              value={field.value}
            />
          ))}
        </>
      ) : null}

      {request.formDataFiles?.length ? (
        <>
          <DetailRow name={"Form data files: "} value={""} />
          {request.formDataFiles.map((file) => (
            <DetailRow
              key={file.fileName}
              name={`   • ${file.fileName}:`}
              value={`${file.contentType} / ${file.length} B`}
            />
          ))}
        </>
      ) : null}

      <DetailRow
        name={"Headers: "}
        value={headerEntries.length > 0 ? '' : 'Headers are empty'}
      />
      {headerEntries.map(([header, value]) => (
        <DetailRow key={header} name={`   • ${header}:`} value={`${value}`} />
      ))}

      <DetailRow
        name={"Query Parameters: "}
        value={queryEntries.length > 0 ? '' : 'Query parameters are empty'}
      />
      {queryEntries.map(([query, value]) => (
        <DetailRow key={query} name={`   • ${query}:`} value={`${value}`} />
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: {
    padding: 6,
  },
})
