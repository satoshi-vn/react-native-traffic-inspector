# Changelog

Notable changes to this project are listed here.

## Unreleased

Planned for 1.0.0, the first release:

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
- Compiled JavaScript and type definitions, published as
  `@satoshi-vn/rn-network-inspector`
- `addHttpCall` for recording calls from other clients
- Documentation, license and third-party notices

### Security

- Nothing is recorded outside development builds unless enabled
- Share and Save mask common credentials and id numbers by default
- Files created for sharing are deleted automatically
- Image previews load only on request, since that sends a new request
- All recorded bodies together have a size limit
