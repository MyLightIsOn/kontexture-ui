# Kontexture UI

[![CI](https://github.com/MyLightIsOn/kontexture-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MyLightIsOn/kontexture-ui/actions/workflows/ci.yml)

An open source design system and component library: web components built with Lit, themed by design
tokens. Work in progress. See the [decision record](docs/decision-record.md).

## What v0.1 is and is not

v0.1 is still being built. Today the repo holds the design tokens, a build that turns them into CSS,
and checks that include color contrast in light and dark.
There is one component so far, a Button, and nothing is published to npm.

v0.1 is meant to be:

- Web components, written in Lit, for React web apps and browser extensions.
- One visual identity, with light and dark designed together.

v0.1 is not:

- A finished or stable library. Names and APIs can change.
- An accessibility design system. Accessibility matters in every part of it, but using it does not
  make your app accessible or compliant.
- A home for severity, status or AI tokens. Those come later.

## Setup

You need Node 24 LTS. The pnpm version is pinned in `package.json`.

```sh
nvm use
pnpm install
```

## Commands

Run these from the root.

| Command              | What it does                                 |
| -------------------- | -------------------------------------------- |
| `pnpm typecheck`     | Type checks every package and the root tests |
| `pnpm lint`          | Lints the repo with ESLint                   |
| `pnpm format`        | Formats files with Prettier                  |
| `pnpm format:check`  | Checks formatting without changing files     |
| `pnpm test`          | Runs the tests and stories with Vitest       |
| `pnpm storybook`     | Opens the component workbench                |
| `pnpm fixture`       | Opens the hostile page with the extension    |
| `pnpm fixture:check` | Checks the extension fixture headless        |

CI runs the install, typecheck, lint, format check, tests, build and the fixture check on every pull request.

## Packages

`packages/tokens` holds the token files and their checks. `packages/components` holds the [components](packages/components/README.md). `fixtures/extension` holds the [extension fixture](fixtures/extension/README.md). `apps/docs` holds the [Storybook workbench](apps/docs/README.md), and `apps/site` is an empty shell. The tests run from the root with `pnpm test`.

| Path                  | Will hold                                  | Run                                                     |
| --------------------- | ------------------------------------------ | ------------------------------------------------------- |
| `packages/tokens`     | [Design tokens](packages/tokens/README.md) | `pnpm --filter @kontexture/tokens typecheck`            |
| `packages/components` | Web components                             | `pnpm --filter @kontexture/components typecheck`        |
| `apps/docs`           | Storybook workbench                        | `pnpm --filter @kontexture/docs typecheck`              |
| `apps/site`           | Public site                                | `pnpm --filter @kontexture/site typecheck`              |
| `fixtures/extension`  | Extension spike fixture                    | `pnpm --filter @kontexture/fixture-extension typecheck` |

`experiments/composition-pilot` is a [pilot experiment](experiments/composition-pilot/README.md) on
whether accessibility survives when a model builds a screen from several components. It uses Shoelace
and is not part of the library.

`experiments/agent-build-field-and-input` scores the Field and Input that an agent built from the
authoring guide. The [run is written up](docs/experiments/agent-build-field-and-input.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). You can use, change and sell this code if you keep the copyright notice. MIT was picked
because it is short, familiar and puts little in the way of using the components. Apache 2.0 adds a
patent grant, which a component library has little need for.

The license does not cover the Inter and JetBrains Mono fonts. They keep their own (SIL Open Font
License).
