import { Platform, Share, ToastAndroid } from 'react-native'

/*
 * Above this many characters text is never pushed through the OS as a string:
 * - Android hands both the share intent and the clipboard to other processes
 *   over Binder, whose ~1MB transaction limit throws
 *   `TransactionTooLargeException` (the sheet never opens, or the app dies);
 * - chat apps reject or cut pasted messages far below that anyway.
 * A curl with a base64 image body is easily several MB, so it goes as a file.
 */
export const SHARE_AS_FILE_THRESHOLD = 100000

/** Shared files hold request data, so they are deleted after this long. */
const SHARED_FILE_LIFETIME = 10 * 60 * 1000

const isLarge = (text: string) => text.length > SHARE_AS_FILE_THRESHOLD

const showToast = (message: string) => {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT)
  }
}

/* eslint-disable @typescript-eslint/no-var-requires, global-require */
type BlobUtil = {
  fs: {
    dirs: { CacheDir: string }
    isDir: (path: string) => Promise<boolean>
    ls: (path: string) => Promise<string[]>
    mkdir: (path: string) => Promise<void>
    unlink: (path: string) => Promise<void>
    writeFile: (path: string, data: string, encoding: 'utf8') => Promise<void>
  }
}

type RNShare = {
  open: (options: {
    url: string
    type?: string
    filename?: string
    title?: string
    subject?: string
    failOnCancel?: boolean
  }) => Promise<unknown>
}

// Optional peer dependencies, loaded lazily so the inspector works without them.
const loadFileSharing = (): { blobUtil: BlobUtil; rnShare: RNShare } | null => {
  try {
    const blobUtil = require('react-native-blob-util')
    const rnShare = require('react-native-share')

    return {
      blobUtil: blobUtil.default ?? blobUtil,
      rnShare: rnShare.default ?? rnShare,
    }
  } catch (exception) {
    return null
  }
}
/* eslint-enable @typescript-eslint/no-var-requires, global-require */

// The cache dir is what react-native-share's Android FileProvider exposes.
const getSharedDir = (blobUtil: BlobUtil) =>
  `${blobUtil.fs.dirs.CacheDir}/react-native-traffic-inspector`

let cleanupTimer: ReturnType<typeof setTimeout> | undefined

/** Deletes the files written for sharing, except `keepFileName`. */
export const clearSharedFiles = async (keepFileName?: string) => {
  const modules = loadFileSharing()

  if (!modules) {
    return
  }

  const { fs } = modules.blobUtil

  try {
    const dir = getSharedDir(modules.blobUtil)

    if (!(await fs.isDir(dir))) {
      return
    }

    const fileNames = await fs.ls(dir)

    await Promise.all(
      fileNames
        .filter((fileName) => fileName !== keepFileName)
        .map((fileName) =>
          fs.unlink(`${dir}/${fileName}`).catch(() => undefined)
        )
    )
  } catch (exception) {
    // Retried on the next share, on the next start and by the timer.
  }
}

// Not deleted as soon as the sheet closes: the receiving app may still be
// reading. If the app is killed first, the next start deletes the file.
const scheduleCleanup = () => {
  clearTimeout(cleanupTimer)
  cleanupTimer = setTimeout(() => {
    clearSharedFiles().catch(() => undefined)
  }, SHARED_FILE_LIFETIME)
}

/** Writes `text` to a cache file and opens the share sheet with that file. */
const shareAsFile = async (
  text: string,
  fileName: string,
  subject: string
): Promise<boolean> => {
  const modules = loadFileSharing()

  if (!modules) {
    return false
  }

  const { blobUtil, rnShare } = modules

  try {
    // Keeps a file of the same name, which a double tap may still be sharing.
    clearTimeout(cleanupTimer)
    await clearSharedFiles(fileName)

    const dir = getSharedDir(blobUtil)

    if (!(await blobUtil.fs.isDir(dir))) {
      await blobUtil.fs.mkdir(dir)
    }

    const path = `${dir}/${fileName}`

    // Scheduled first as well: the share promise may never settle on Android.
    scheduleCleanup()
    await blobUtil.fs.writeFile(path, text, 'utf8')

    await rnShare.open({
      url: `file://${path}`,
      type: 'text/plain',
      filename: fileName,
      title: subject,
      subject,
      failOnCancel: false,
    })
    scheduleCleanup()

    return true
  } catch (exception) {
    scheduleCleanup()

    return false
  }
}

const shareAsText = async (message: string, subject: string) => {
  try {
    await Share.share({ message }, { subject, dialogTitle: subject })
  } catch (exception) {
    // The user dismissing the sheet is not an error worth surfacing.
  }
}

/**
 * Shares text through the OS sheet.
 * Large text is shared as `fileName` instead of inline, so nothing is cut.
 */
export const shareText = async (
  message: string,
  subject = 'Request Details',
  fileName = 'request.txt'
) => {
  if (!isLarge(message)) {
    await shareAsText(message, subject)

    return
  }

  if (await shareAsFile(message, fileName, subject)) {
    return
  }

  // No file sharing available. iOS takes a large string fine; Android would
  // blow the Binder limit, so it gets a clearly marked cut instead.
  if (Platform.OS === 'android') {
    showToast('Too large to share in full: install react-native-share')
    await shareAsText(
      `${message.slice(0, SHARE_AS_FILE_THRESHOLD)}\n\n[truncated: ${message.length} characters in total]`,
      subject
    )

    return
  }

  await shareAsText(message, subject)
}

export type CopyResult = 'copied' | 'too-large' | 'unavailable'

/** Copies text to the clipboard when the clipboard module is installed. */
export const copyText = (text: string): CopyResult => {
  // Android's clipboard also goes over Binder: a multi MB string throws
  // `TransactionTooLargeException` from native code and takes the app down.
  if (Platform.OS === 'android' && isLarge(text)) {
    return 'too-large'
  }

  try {
    // Optional peer dependency — the inspector still works without it.
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const clipboard = require('@react-native-clipboard/clipboard')

    ;(clipboard.default ?? clipboard).setString(text)

    return 'copied'
  } catch (exception) {
    return 'unavailable'
  }
}

/** Copies when it safely can, then shares; tells Android users what happened. */
export const copyAndShare = (
  text: string,
  { label, subject, fileName }: { label: string; subject: string; fileName: string }
) => {
  const copied = copyText(text)

  if (copied === 'copied') {
    showToast(`${label} copied to clipboard`)
  } else if (copied === 'too-large') {
    showToast(`${label} is too large to copy, sharing it as a file`)
  }

  return shareText(text, subject, fileName)
}
