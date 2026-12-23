# Monorepo Skeleton Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A pnpm workspace with five empty packages that installs, typechecks, lints and format-checks from a clean clone (issue #1).

**Architecture:** One root holds all tool config and dev dependencies. Each package is a private shell with its own `tsconfig.json` extending a strict base, and `pnpm typecheck` runs every package's script.

**Tech Stack:** Node 24 LTS, pnpm 12.30.1, TypeScript 6.0, ESLint 10, typescript-eslint 8, Prettier 3.

**Spec:** `docs/superpowers/specs/2026-12-23-monorepo-skeleton-design.md`

## Global Constraints

- Node 24 LTS; pnpm 12.30.1, both pinned in the repo.
- Every package is `"private": true`, `"type": "module"`, version `0.0.0`.
- TypeScript `~6.0.3`. Not 7.x: typescript-eslint 8.77 requires `<6.1.0`.
- Empty shells only: no Lit, Storybook, site framework, tests, CI or license.
- Do not move or reformat `kontexture-tokens/` (that is #5) or anything in `docs/`.
- Lit and web component lint plugins wait for the first component (#19, #20).
- Work on branch `chore/1-monorepo-skeleton`. Do not push.

## Review Focus

- A contributor on Node 22 or 25 runs `pnpm install`: it should fail with a message naming the required version (Task 1, Step 4).
- A type error in any one package: `pnpm typecheck` should exit non-zero, not skip it (Task 1, Step 5).
- `pnpm format` on a clean tree should leave token files, docs and board data untouched (Task 2, Step 4).
- Lint after a later build: files in `dist/`, `storybook-static/` and `coverage/` should be ignored (Task 2, Step 3).
- The existing `scripts/board/setup-board.mjs` uses Node globals: lint should pass without rewriting it (Task 2, Step 3).

---

### Task 1: Workspace and strict TypeScript

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `.nvmrc`, `tsconfig.base.json`, `pnpm-lock.yaml` (generated)
- Create, for each of `packages/tokens`, `packages/components`, `apps/docs`, `apps/site`, `fixtures/extension`: `package.json`, `tsconfig.json`, `src/index.ts`, `README.md`

**Interfaces:**
- Produces: root script `typecheck` = `pnpm -r typecheck`; package names `@kontexture/tokens`, `@kontexture/components`, `@kontexture/docs`, `@kontexture/site`, `@kontexture/fixture-extension`.

- [ ] **Step 1: Write the root config**

`package.json`: name `kontexture-ui`, private, type module, `"packageManager": "pnpm@12.30.1"`, `"engines": { "node": ">=24 <25" }`, dev dependency `typescript` `~6.0.3`.
`pnpm-workspace.yaml`: packages `packages/*`, `apps/*`, `fixtures/*`; `engineStrict: true`.
`.nvmrc`: `24`.
`tsconfig.base.json` compiler options: `strict: true`, `target: "ES2022"`, `lib: ["ES2022", "DOM", "DOM.Iterable"]`, `module: "ESNext"`, `moduleResolution: "bundler"`, `verbatimModuleSyntax: true`, `isolatedModules: true`, `skipLibCheck: true`, `noEmit: true`.

- [ ] **Step 2: Write the five packages**

Each `package.json` has script `"typecheck": "tsc -p tsconfig.json"`. Each `tsconfig.json` extends `../../tsconfig.base.json` and includes `["src"]`. Each `src/index.ts` is `export {};`. Each README says in two or three lines what the package will hold, which issue fills it (tokens #5, components #19, docs #22, site not yet filed, fixture #15) and that `pnpm --filter <name> typecheck` is the only thing to run today.

- [ ] **Step 3: Install and typecheck**

Run: `pnpm install && pnpm typecheck`
Expected: exit 0, five packages reported.

- [ ] **Step 4: Check the Node version guard**

Run: `source ~/.nvm/nvm.sh && nvm exec 25.4.0 ~/.nvm/versions/node/v24.24.0/bin/pnpm install`
Expected: non-zero exit naming the unsupported Node version. If it succeeds, confirm which Node pnpm used and fix the setting.

- [ ] **Step 5: Check that a type error fails the run**

Temporarily put `export const n: number = "x";` in `fixtures/extension/src/index.ts`, run `pnpm typecheck` (expected: non-zero, TS2322), then restore `export {};`.

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-workspace.yaml pnpm-lock.yaml .nvmrc tsconfig.base.json packages apps fixtures
git commit -m "Add pnpm workspace with strict TypeScript (#1)"
```

### Task 2: Lint, format and README

**Files:**
- Create: `eslint.config.js`, `.prettierrc.json`, `.prettierignore`
- Modify: `package.json`, `README.md`, `pnpm-lock.yaml`

**Interfaces:**
- Consumes: root `package.json` and `typecheck` from Task 1.
- Produces: root scripts `lint` = `eslint .`, `format` = `prettier --write .`, `format:check` = `prettier --check .`

- [ ] **Step 1: Add dev dependencies and scripts**

`eslint@^10.17.0`, `@eslint/js@^10.0.1`, `typescript-eslint@^8.77.0`, `eslint-config-prettier@^10.2.0`, `globals@^17.15.1`, `prettier@^3.10.3`.

- [ ] **Step 2: Write the config**

`eslint.config.js`: flat config with `@eslint/js` recommended, typescript-eslint recommended, then `eslint-config-prettier` last; Node globals for `**/*.{js,mjs}`; ignore `**/dist/**`, `**/storybook-static/**`, `**/coverage/**`.
`.prettierrc.json`: `{ "printWidth": 100 }`.
`.prettierignore`: `docs/`, `kontexture-tokens/`, `scripts/board/`, `pnpm-lock.yaml`, `dist/`, `storybook-static/`, `coverage/`.

- [ ] **Step 3: Check lint**

Run: `pnpm lint` (expected: exit 0). Then add `dist/x.js` containing `var a = b` under `packages/tokens`, run again (expected: still exit 0), and delete it. Then add `const unused = 1;` to `packages/tokens/src/index.ts` (expected: non-zero, `no-unused-vars`) and restore it.

- [ ] **Step 4: Check format**

Run: `pnpm format && git status --short && pnpm format:check`
Expected: only files from this branch change; nothing under `docs/`, `kontexture-tokens/` or `scripts/board/`.

- [ ] **Step 5: Write the root README**

Setup (`nvm use`, `pnpm install`), the four root commands, and a table of the five packages with their paths and the `pnpm --filter` command.

- [ ] **Step 6: Commit**

```bash
git add eslint.config.js .prettierrc.json .prettierignore package.json pnpm-lock.yaml README.md packages apps fixtures
git commit -m "Add root lint and format commands (#1)"
```

- [ ] **Step 7: Verify from a clean clone**

Clone the branch into an empty directory in the scratchpad and run `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm format:check`.
Expected: all exit 0.
