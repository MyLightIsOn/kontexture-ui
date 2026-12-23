# Monorepo skeleton (issue #1)

## Intent

The base every other card builds on: a pnpm workspace that installs from a clean clone, with strict
TypeScript and lint and format commands at the root. Decisions D24 and D25.

## Design

| Path | Package |
| --- | --- |
| `packages/tokens` | `@kontexture/tokens` |
| `packages/components` | `@kontexture/components` |
| `apps/docs` | `@kontexture/docs` (Storybook workbench) |
| `apps/site` | `@kontexture/site` (public front door of the product) |
| `fixtures/extension` | `@kontexture/fixture-extension` |

- Every package is private and has a `typecheck` script, a README and a `tsconfig.json` that extends
  the strict `tsconfig.base.json`. They are empty shells.
- ESLint with typescript-eslint, plus Prettier, run from the root.
- Node 24 LTS and pnpm 12.30.1, pinned in the repo.
- The root README explains how to run each package.

## Approaches

- **ESLint and Prettier (chosen).** Two tools, with plugins for Lit and web component rules.
- **Biome.** One faster tool, without those rules.

## The site

`apps/site` lives in this repo so it can use tokens and components from the workspace, and one pull
request can change a component and its page together. The case study and blog stay on the portfolio.
A separate repo would suit a site that consumes only published releases.

This adds to D23. #29 is the place to record it. The site's framework is not chosen.

## Not in scope

Token files (#5), CI (#2), the fixture's content (#15), Storybook (#22), tests (#23), release
tooling (#33).

## Done when

`pnpm install`, `pnpm typecheck`, `pnpm lint` and `pnpm format:check` pass from a fresh clone.
