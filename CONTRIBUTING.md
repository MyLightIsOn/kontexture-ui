# Contributing

## Setup

You need Node 24 LTS. The pnpm version is pinned in `package.json`.

```sh
nvm use
pnpm install
pnpm --filter @kontexture/components exec playwright install chromium
```

`pnpm test` runs the component tests and the stories in that Chromium. `pnpm storybook` opens the
components in a browser while you work on them.

Before you open a pull request, run what CI runs:

```sh
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
pnpm fixture:check
```

`pnpm test` and `pnpm fixture:check` need a browser. The [fixture README](fixtures/extension/README.md) covers the second.

If you changed a color or a contrast pair, run `pnpm report` and commit the result.

## Branches and pull requests

`main` only takes changes through a pull request, and the `check` job has to pass. Work from the
[issue list](https://github.com/MyLightIsOn/kontexture-ui/issues). Each issue says when it is done.

## Commit style

Write one plain sentence that starts with a verb, such as "Add the token validation checks". Put the
issue number at the end in parentheses: `(#6)`. If the reason isn't obvious, explain it in the commit
body.

## How decisions are recorded

Decisions live in the [decision record](docs/decision-record.md). Each one has a number (D1, D2 and
so on), the alternatives that were considered, the reason for the pick and one of these labels:

- **Decided:** safe to build on.
- **Provisional:** agreed for now, with a condition for revisiting it.
- **Open:** raised but not settled.
- **Proposed:** recommended and not yet confirmed.

If your change makes or reverses a decision, update the record in the same pull request, including the
decision index at the bottom.

## License

The project uses the [MIT License](LICENSE). Your contributions are released under it too.
