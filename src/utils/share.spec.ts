import {
  clearSharedFiles,
  copyAndShare,
  SHARE_AS_FILE_THRESHOLD,
  shareText,
} from './share'

const mockFiles = new Set<string>()
const mockOpen = jest.fn(() => Promise.resolve())
const mockSetString = jest.fn()
const mockShare = jest.fn((_content: { message: string }) => Promise.resolve())

jest.mock(
  'react-native',
  () => ({
    Platform: { OS: 'ios' },
    Share: { share: (content: { message: string }) => mockShare(content) },
    ToastAndroid: { show: jest.fn(), SHORT: 0 },
  }),
  { virtual: true }
)
jest.mock(
  'react-native-blob-util',
  () => ({
    fs: {
      dirs: { CacheDir: '/cache' },
      isDir: () => Promise.resolve(true),
      ls: () =>
        Promise.resolve([...mockFiles].map((path) => path.split('/').pop())),
      mkdir: () => Promise.resolve(),
      unlink: (path: string) => Promise.resolve(mockFiles.delete(path)),
      writeFile: (path: string) => Promise.resolve(mockFiles.add(path)),
    },
  }),
  { virtual: true }
)
jest.mock('react-native-share', () => ({ open: () => mockOpen() }), {
  virtual: true,
})
jest.mock(
  '@react-native-clipboard/clipboard',
  () => ({ setString: (text: string) => mockSetString(text) }),
  { virtual: true }
)

const DIR = '/cache/react-native-traffic-inspector'
const LARGE = 'a'.repeat(SHARE_AS_FILE_THRESHOLD + 1)

describe('sharing', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.clearAllMocks()
    mockFiles.clear()
  })

  afterEach(() => jest.useRealTimers())

  it('deletes older files on the next share', async () => {
    mockFiles.add(`${DIR}/old.txt`)
    await shareText(LARGE, 'subject', 'new.txt')

    expect([...mockFiles]).toEqual([`${DIR}/new.txt`])
  })

  it('deletes a shared file after ten minutes', async () => {
    await shareText(LARGE, 'subject', 'new.txt')
    await jest.advanceTimersByTimeAsync(9 * 60 * 1000)
    expect(mockFiles.size).toBe(1)

    await jest.advanceTimersByTimeAsync(60 * 1000)
    expect(mockFiles.size).toBe(0)
  })

  it('deletes it even when the share sheet never reports back', async () => {
    mockOpen.mockReturnValueOnce(new Promise(() => undefined))
    shareText(LARGE, 'subject', 'new.txt')
    await jest.advanceTimersByTimeAsync(0)
    expect(mockFiles.size).toBe(1)

    await jest.advanceTimersByTimeAsync(10 * 60 * 1000)
    expect(mockFiles.size).toBe(0)
  })

  it('deletes every file on request', async () => {
    mockFiles.add(`${DIR}/old.txt`)
    await clearSharedFiles()

    expect(mockFiles.size).toBe(0)
  })

  it('does not copy what is only shared', async () => {
    await shareText('small')
    await shareText(LARGE)

    expect(mockSetString).not.toHaveBeenCalled()
  })

  it('copies and shares a curl straight away', async () => {
    await copyAndShare('curl', {
      label: 'Curl',
      subject: 'subject',
      fileName: 'curl.txt',
    })

    expect(mockSetString).toHaveBeenCalledWith('curl')
    expect(mockShare).toHaveBeenCalledWith({ message: 'curl' })
  })
})
