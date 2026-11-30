# Third-party notices

The [MIT License](LICENSE) covers the original work in this project. The parts
below are based on third-party work, which remains under its own license.
Each file listed here carries a notice saying it was modified.

## Alice

- Source: <https://pub.dev/packages/alice/versions/0.2.4>
- Repository: <https://github.com/jhomlala/alice>
- Version: 0.2.4, through a customised copy
- Author: Jakub Homlala and contributors
- License: Apache License 2.0 - see [licenses/Apache-2.0.txt](licenses/Apache-2.0.txt)

Changes: these files were rewritten from Dart and Flutter to TypeScript and
React Native, then modified further:

- `src/core/call-store.ts`
- `src/core/constants.ts`
- `src/core/network-inspector.ts`
- `src/model/http-call.ts`
- `src/ui/components/call-list-item.tsx`
- `src/ui/components/detail-row.tsx`
- `src/ui/components/popup-menu.tsx`
- `src/ui/components/sort-dialog.tsx`
- `src/ui/components/status.ts`
- `src/ui/screens/call-details-screen.tsx`
- `src/ui/screens/calls-list-screen.tsx`
- `src/ui/screens/stats-screen.tsx`
- `src/ui/screens/tabs/error-tab.tsx`
- `src/ui/screens/tabs/overview-tab.tsx`
- `src/ui/screens/tabs/request-tab.tsx`
- `src/ui/screens/tabs/response-tab.tsx`
- `src/utils/call-log.ts`
- `src/utils/conversion-helper.ts`
- `src/utils/parser.ts`

This project is not affiliated with or endorsed by the authors of Alice.

## Material Icons

- Source: <https://github.com/google/material-design-icons>
- Author: Google
- License: Apache License 2.0 - see [licenses/Apache-2.0.txt](licenses/Apache-2.0.txt)

Changes: the path data of selected icons is embedded in
`src/ui/components/icon.tsx` and drawn with `react-native-svg`.
