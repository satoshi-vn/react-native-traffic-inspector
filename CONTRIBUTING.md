# Contributing

Contributions are welcome, from bug reports and documentation to code. Please
follow the [code of conduct](CODE_OF_CONDUCT.md).

Report vulnerabilities as described in [SECURITY.md](SECURITY.md), not in a
public issue.

## Development workflow

You need Node.js 20 or later and npm.

```sh
git clone https://github.com/satoshi-vn/react-native-traffic-inspector.git
cd react-native-traffic-inspector
npm ci
```

`npm ci` also builds the package into `lib/`.

| Command | What it does |
| --- | --- |
| `npm run typecheck` | Checks the types |
| `npm test` | Runs the tests |
| `npm run build` | Builds `lib/` |

### Try it in an app

Install a packed copy, the same way npm would. Linking the folder would give the
app a second copy of React and React Native.

```sh
# In this repository
npm pack

# In your app
npm install ../react-native-traffic-inspector/react-native-traffic-inspector-1.0.0.tgz
```

Use the name of the file that `npm pack` prints. After each change, pack and
install it again, then restart Metro with `--reset-cache`.

Add a test for every bug fix or behaviour change where you can. Try changes to
the screens, sharing or the floating button on both iOS and Android.

### Commit messages

Start the message with the type of change:

- `feat`: a new feature
- `fix`: a bug fix
- `refactor`: a code change that does not affect behaviour
- `docs`: documentation only
- `test`: tests only
- `chore`: anything else, such as configuration

For example: `fix: quote unusual methods in cURL commands`.

### Submitting a change

- Keep it small and about one thing. For a larger change, open an issue first.
- Explain the problem, the solution and how you tested it.
- Update the README and the "Unreleased" section of the
  [changelog](CHANGELOG.md) when behaviour changes.
- Never include real tokens, personal data, internal addresses or screenshots
  of a real app.
- Only submit work you have the right to share. If any of it comes from another
  project, say so and update
  [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Your contributions are licensed under the project's [MIT License](LICENSE),
except for third-party work, which keeps its own license.

## Releasing

For maintainers with publish access to the package on npm, with two-factor
authentication turned on:

1. Move the changes from "Unreleased" in the [changelog](CHANGELOG.md) to the
   new version, with its date.
2. Set the new version with `npm version <version> --no-git-tag-version`. Skip
   this for the first release, 1.0.0.
3. Run `npm ci`, then check the files that will be published with
   `npm pack --dry-run`.
4. Commit and push the changes.
5. Run `npm publish`. It runs the type check, tests and build first.
6. Tag the commit, for example `v1.0.0`, push the tag, and create a GitHub
   release from it.

Use npm rather than Yarn 1 to pack and publish, because Yarn 1 ignores some of
the `files` rules. Never commit an npm token.
