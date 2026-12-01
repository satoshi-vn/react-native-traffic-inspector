# react-native-traffic-inspector [![GitHub stars](https://img.shields.io/github/stars/satoshi-vn/react-native-traffic-inspector?label=Star%20Project&style=social)](https://github.com/satoshi-vn/react-native-traffic-inspector/stargazers)

[![npm](https://img.shields.io/npm/v/react-native-traffic-inspector)](https://www.npmjs.com/package/react-native-traffic-inspector)
[![npm downloads](https://img.shields.io/npm/dm/react-native-traffic-inspector)](https://www.npmjs.com/package/react-native-traffic-inspector)
[![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android-blue)](#screenshots)
[![License](https://img.shields.io/badge/license-MIT%20AND%20Apache--2.0-blue)](#license)

An in-app HTTP inspector for React Native: see every request your app makes,
right on the device, without a debugger or a proxy.

It runs only in development builds by default, and you can turn it on in
[release builds](#release-builds) too.

## Features

- Records everything sent through `XMLHttpRequest`, including `fetch` and
  `axios`, on iOS and Android
- Floating, draggable button that opens the inspector from any screen
- Request and response headers, bodies, sizes, timing and errors
- Search, sorting and statistics
- Replayable cURL commands that handle quotes and large bodies, such as base64
  images (not `FormData` or binary bodies)
- Shares a single call or saves all of them, with common credentials masked
- Shares long text as a file, so nothing is cut off (with
  [optional libraries](#optional-libraries))
- Can be turned on in release builds, for example for testers
- Light and dark themes
- Ready-made [react-native-navigation](#react-native-navigation) integration
- Written in TypeScript, with no native code of its own

## Screenshots

### iOS

<p float="left" align="center">
  <img src="https://raw.githubusercontent.com/satoshi-vn/react-native-traffic-inspector/HEAD/.github/images/ios-list.png" alt="List of calls, light theme" width="240" />
  <img src="https://raw.githubusercontent.com/satoshi-vn/react-native-traffic-inspector/HEAD/.github/images/ios-details.png" alt="Response details, light theme" width="240" />
</p>
<p float="left" align="center">
  <img src="https://raw.githubusercontent.com/satoshi-vn/react-native-traffic-inspector/HEAD/.github/images/ios-list-dark.png" alt="List of calls, dark theme" width="240" />
  <img src="https://raw.githubusercontent.com/satoshi-vn/react-native-traffic-inspector/HEAD/.github/images/ios-details-dark.png" alt="Response details, dark theme" width="240" />
</p>

### Android

<p float="left" align="center">
  <img src="https://raw.githubusercontent.com/satoshi-vn/react-native-traffic-inspector/HEAD/.github/images/android-list.png" alt="List of calls on Android, light theme" width="240" />
  <img src="https://raw.githubusercontent.com/satoshi-vn/react-native-traffic-inspector/HEAD/.github/images/android-details.png" alt="Response details on Android, light theme" width="240" />
</p>
<p float="left" align="center">
  <img src="https://raw.githubusercontent.com/satoshi-vn/react-native-traffic-inspector/HEAD/.github/images/android-list-dark.png" alt="List of calls on Android, dark theme" width="240" />
  <img src="https://raw.githubusercontent.com/satoshi-vn/react-native-traffic-inspector/HEAD/.github/images/android-details-dark.png" alt="Response details on Android, dark theme" width="240" />
</p>

The screenshots use made-up data. Status colours: 2xx green, 3xx orange, 4xx,
5xx and errors red, pending grey.

## Setup

### Install

```sh
yarn add react-native-traffic-inspector
```

or

```sh
npm install react-native-traffic-inspector
```

You also need `react-native-svg`. If it is new to your app, install its pods and
rebuild the app. The inspector has no native code of its own.

If Metro reports that `react-native-svg` cannot resolve `buffer`, add `buffer` to
your app too: some versions of `react-native-svg` use it without installing it.

#### Optional libraries

Each is loaded only if your app already has it:

| Library | Adds |
| --- | --- |
| `@react-native-clipboard/clipboard` | Copying a cURL command |
| `react-native-blob-util` and `react-native-share` (both) | Sharing text over 100,000 characters as a `.txt` file |
| `react-native-navigation` | Required for the `react-native-traffic-inspector/rnn` entry |

Without file sharing, iOS still shares long text in full. Android shares a
clearly marked, shortened version, because it cannot pass more than about 1 MB
between apps.

### Wrap your app

```tsx
import { NetworkInspectorProvider } from 'react-native-traffic-inspector'

export const App = () => (
  <NetworkInspectorProvider config={{ theme: 'dark', maxCallsCount: 500 }}>
    <RootNavigator />
  </NetworkInspectorProvider>
)
```

This starts recording, shows the floating button and opens the inspector full
screen. Pass `showBubble={false}` to hide the button and call
`networkInspector.show()` yourself.

A plain `import` still puts the inspector's code in release bundles, where it
stays inactive. To leave it out, `require` it inside `if (__DEV__)`, as in the
next section.

### react-native-navigation

Apps that use `react-native-navigation` import `react-native-traffic-inspector/rnn`
instead of wrapping the root:

```tsx
// Type only, so it is erased at build time.
type Inspector = typeof import('react-native-traffic-inspector/rnn')

let inspector: Inspector | null = null

// `require` inside `if (__DEV__)` keeps the code out of release bundles. An
// `import` would not.
if (__DEV__) {
  inspector = require('react-native-traffic-inspector/rnn') as Inspector
  inspector.setupNetworkInspector({
    title: 'My App - Inspector',
    appName: 'my-app',
    ignoredPatterns: [/\/socket\.io\//],
    // Lifts the launcher above a bottom tab bar; the default is 60.
    bubbleBottom: 120,
  })
}

Navigation.events().registerAppLaunchedListener(() => {
  inspector?.showNetworkInspectorBubble()
})
```

Call `setupNetworkInspector` before the app launched event fires. It also adds
`showNetworkInspector()` to `globalThis`, so you can open the inspector from the
React Native DevTools console. The button comes back by itself after
`Navigation.dismissAllOverlays()`, for example during a forced logout.

Only this entry imports `react-native-navigation`.

### Release builds

The inspector is off in release builds unless you turn it on. To use it there,
for example in a build for testers, load it normally instead of inside
`if (__DEV__)`, and put it behind a flag:

```tsx
import { NetworkInspectorProvider } from 'react-native-traffic-inspector'

// Set this in your build configuration. Keep it off in builds for the public.
declare const INSPECTOR_ENABLED: boolean

export const App = () => (
  <NetworkInspectorProvider enabled={INSPECTOR_ENABLED}>
    <RootNavigator />
  </NetworkInspectorProvider>
)
```

With `react-native-navigation`, load the `/rnn` entry when the flag is on and
pass `enabled: true` to `setupNetworkInspector`.

> **Warning:** anyone who can open the inspector can see and export real tokens,
> passwords and personal data. Do not turn it on for everyone in a public
> release. Read [Security](#security) first.

`startNetworkLogging`, the low-level function, does not check `enabled` or
`__DEV__`, so call it only where you want to record.

## Options

Pass these to `config` on the provider, or to `setupNetworkInspector`:

| Option | Default | Meaning |
| --- | --- | --- |
| `enabled` | `__DEV__` | `true` also allows recording in release builds. With the provider, use its `enabled` prop instead |
| `title` | `'Network Inspector'` | App bar title |
| `appName` | `'App'` | Written into shared and saved logs |
| `theme` | `'light'` | `'light'` or `'dark'` |
| `maxCallsCount` | `1000` | Number of calls kept in memory |
| `maxTotalBodySize` | `50000000` | Rough limit, in characters, for all bodies together. The oldest calls are dropped beyond it; the newest is always kept |
| `ignoredHosts` | `[]` | Hosts to skip, with the port if the URL has one |
| `ignoredPatterns` | `[]` | Regexes for URLs to skip |
| `ignoredContentTypes` | – | Regex for content types whose request and response bodies are not recorded, e.g. `/^image\//`. `FormData` counts as `multipart/form-data` |
| `redactExports` | `true` | Masks common sensitive values in Share and Save, but not in cURL |
| `redactedFields` | `[]` | Extra header, query and body field names to mask, e.g. `['frontImage']` |
| `bubbleBottom` | `60` | Only for `setupNetworkInspector`: distance between the button and the bottom edge |

Metro and dev server traffic is always skipped.

## cURL

Tap **Curl** on a call to copy the command and open the share sheet. Commands
are written for POSIX shells such as bash, zsh and sh.

- Bodies over 100,000 bytes are piped through stdin, because passing them as an
  argument can fail with `Argument list too long`.
- Commands over 100,000 characters are shared as a file when the
  [optional libraries](#optional-libraries) are installed. Run it with
  `bash curl-<id>.txt`.
- `FormData`, binary and ignored bodies are not recorded, so their commands
  cannot be replayed.

## Record calls from other clients

For traffic that does not go through `XMLHttpRequest`, such as native code or
websockets:

```ts
import { networkInspector } from 'react-native-traffic-inspector'

const id = networkInspector.addHttpCall({
  client: 'MyNativeClient',
  loading: true,
  method: 'GET',
  uri: 'https://api.example.com/v1/orders',
  duration: 0,
  request: { time: Date.now(), size: 0, headers: {}, body: null,
    contentType: 'application/json', queryParameters: {}, cookies: [] },
})
```

## Security

The inspector records real traffic, so treat what it shows as confidential. Use
test accounts, and never post an export in a public chat or ticket.

- **On screen** everything is shown in full. Calls stay in memory, also after a
  logout, until they are deleted, dropped by a limit, or the app restarts.
- **Share and Save** mask common credentials and id numbers in urls, headers,
  bodies and errors, including in the curl they contain, so that curl cannot be
  replayed as is. Masking works on names and known token formats, so it is best
  effort: it misses secrets in free text, url paths or fields with unusual
  names. Photos and other personal data are kept. Add names to `redactedFields`,
  and check an export before sending it.
- **Curl** is exported in full, without masking, so it can be replayed. Tapping
  it copies the command and opens the share sheet straight away (Android does
  not copy a command over 100,000 characters). It stays on the clipboard even if
  you cancel sharing, and the clipboard module cannot mark it as sensitive on
  Android or keep it off other devices on iOS.
- **Shared files** are deleted on the next file share, about 10 minutes after
  sharing, when calls are deleted, and the next time the inspector starts. A
  paused or closed app deletes them once it runs the inspector again. Copies
  already sent to other apps are not affected.
- **Images** are only loaded when you tap "Load image": that sends a new GET
  request with the recorded headers, including any token.

## Why

Desktop tools need a debugger or a proxy, so they are hard to use on a tester's
device. This inspector runs inside the app: testers can see what went wrong and
send developers a log or a command that reproduces it.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to set up, test and submit
changes, and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for how we work together.
To report a vulnerability, follow [SECURITY.md](SECURITY.md). Changes are listed
in [CHANGELOG.md](CHANGELOG.md).

## License

This project is licensed under the MIT License - see [LICENSE](LICENSE). Some
parts are based on third-party work under the Apache License 2.0 - see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
