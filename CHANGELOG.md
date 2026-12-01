# Changelog

Notable changes to this project are listed here.

## Unreleased

## 1.0.2 - 2026-12-01

The first version on npm. The code is the same as in 1.0.1.

### Changed

- Install instructions, badges and screenshot links for npm

## 1.0.1 - 2026-11-30

### Fixed

- Android: the Share button and the end of the list are no longer hidden behind
  the navigation bar

## 1.0.0 - 2026-11-30

The first release, available from the `v1.0.0` Git tag only.

### Added

- Recording of `XMLHttpRequest` calls, including `fetch` and `axios`
- List of calls with search, sorting, statistics and delete
- Call details with headers, bodies, sizes, timing and errors
- Draggable button that opens the inspector, and a `react-native-navigation`
  integration that brings the button back when the app dismisses all overlays
- cURL commands, with large bodies piped through stdin
- Share and Save, with long text shared as a file when the optional libraries
  are installed
- Light and dark themes
- Opt-in support for release builds
- Compiled JavaScript and type definitions, built during the install
- `addHttpCall` for recording calls from other clients
- Documentation, license and third-party notices

### Security

- Nothing is recorded outside development builds unless enabled
- Share and Save mask common credentials and id numbers by default
- Files created for sharing are deleted automatically
- Image previews load only on request, since that sends a new request
- All recorded bodies together have a size limit

### Fixed

- Android: closing the inspector no longer leaves the app's screens shifted down
- Android: no extra space above the inspector's app bar

### Known issues

- The button returns to its starting position when the inspector closes.
- New calls appear at the top of the list, so rows can move as you tap.
