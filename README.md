# Kontexture UI

[![CI](https://github.com/MyLightIsOn/kontexture-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MyLightIsOn/kontexture-ui/actions/workflows/ci.yml)

An open source design system and component library: web components built with Lit, themed by design
tokens. Work in progress. See the [decision record](docs/decision-record.md).

## Setup

You need Node 24 LTS. The pnpm version is pinned in `package.json`.

```sh
nvm use
pnpm install
```

## Commands

Run these from the root.

| Command             | What it does                                 |
| ------------------- | -------------------------------------------- |
| `pnpm typecheck`    | Type checks every package and the root tests |
| `pnpm lint`         | Lints the repo with ESLint                   |
| `pnpm format`       | Formats files with Prettier                  |
| `pnpm format:check` | Checks formatting without changing files     |
| `pnpm test`         | Runs the tests with Vitest                   |

CI runs the install, typecheck, lint, format check and tests on every pull request.

## Packages

`packages/tokens` holds the token files and their checks. The other packages are empty shells. The tests run from the root with `pnpm test`.

| Path                  | Will hold                                  | Run                                                     |
| --------------------- | ------------------------------------------ | ------------------------------------------------------- |
| `packages/tokens`     | [Design tokens](packages/tokens/README.md) | `pnpm --filter @kontexture/tokens typecheck`            |
| `packages/components` | Web components                             | `pnpm --filter @kontexture/components typecheck`        |
| `apps/docs`           | Storybook workbench                        | `pnpm --filter @kontexture/docs typecheck`              |
| `apps/site`           | Public site                                | `pnpm --filter @kontexture/site typecheck`              |
| `fixtures/extension`  | Extension spike fixture                    | `pnpm --filter @kontexture/fixture-extension typecheck` |
