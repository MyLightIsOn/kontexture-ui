# Token Build and Resolver File Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `pnpm build` turns the token files into one `tokens.css` that holds both modes (#9, #10).

**Architecture:** Terrazzo reads a resolver file and writes a light block and a dark block. The CSS plugin options live in their own module, so the test can reuse them for a per-mode build and compare the two.

**Tech Stack:** Node 24, pnpm, Terrazzo 2.11.0, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-23-token-build-design.md`. The working configs are in `docs/spikes/2026-12-23-terrazzo-vs-style-dictionary.md`, under "Configs used".

## Global Constraints

- `@terrazzo/cli`, `@terrazzo/plugin-css` and `@terrazzo/token-tools`: exactly `2.11.0`, dev dependencies of `packages/tokens`.
- Output: `packages/tokens/dist/tokens.css`. Sizes in rem (px / 16), including inside shadows.
- Light selector: `:root, :host`, with `color-scheme: light`.
- Dark selector: `:root[data-kx-theme="dark"], :host([data-kx-theme="dark"])`, with `color-scheme: dark`.
- No `prefers-color-scheme` rule.
- Property names: `--kx-` plus the token path with dots as hyphens.
- Commit messages: one plain sentence starting with a verb, ending in the issue number, e.g. `(#9)`.

## Review Focus

- A token file is added but not listed in the resolver: it passes the checks and is missing from the CSS. Tested in Task 1.
- The dark block comes before the light block or loses on specificity: the attribute does nothing. Tested in Task 1 and checked in a browser.
- A component includes `tokens.css`: it turns light inside a dark app. Documented in Task 2.
- The attribute is put on an inner element of a page to darken one panel: nothing happens. The README says it goes on `<html>` or the shadow host (Task 2).
- `pnpm build` is run locally on broken tokens: Terrazzo accepts some faults silently. The README says to run `pnpm test` first (Task 2).

---

### Task 1: Build both modes from a resolver file

**Files:**
- Create: `packages/tokens/tokens/kx.resolver.json`
- Create: `packages/tokens/build/css.js`
- Create: `packages/tokens/terrazzo.config.js`
- Create: `packages/tokens/test/build.test.ts`
- Modify: `packages/tokens/package.json`, `pnpm-lock.yaml`, `.gitignore`

**Interfaces:**
- Consumes: `check(sources).names.light: string[]` and `loadSources(dir)` from `packages/tokens/src`.
- Produces: `kxCss(options)` in `build/css.js`, returning the Terrazzo CSS plugin with `filename: "tokens.css"`, the rem transform and the `--kx-` `variableName`, merged with `options`. Script `build` in `@kontexture/tokens`: `tz build`. Export `"./tokens.css": "./dist/tokens.css"`.

- [ ] **Step 1: Add the dependencies**

Run: `pnpm --filter @kontexture/tokens add -D -E @terrazzo/cli@2.11.0 @terrazzo/plugin-css@2.11.0 @terrazzo/token-tools@2.11.0`

- [ ] **Step 2: Write the failing test**

`test/build.test.ts` runs `pnpm exec tz build --config <file>` with cwd `packages/tokens`:

- the real config, twice, reading `dist/tokens.css` after each;
- one temporary config per mode, in a `mkdtempSync(join(pkg, ".build-test-"))` folder removed in `afterAll`. It lists the two primitive files, `semantic.base` and `semantic.<mode>` by absolute path, and uses `kxCss({ baseSelector: ":root, :host" })`.

A helper `blocks(css)` returns `{ selector, declarations: Record<string, string> }[]`. Tests:

```ts
it("writes a light block then a dark block", () => {
  expect(blocks(first).map((b) => b.selector)).toEqual([
    ":root, :host",
    ':root[data-kx-theme="dark"], :host([data-kx-theme="dark"])',
  ]);
  expect(first).not.toContain("prefers-color-scheme");
});

it.each(["light", "dark"])("matches the per-mode build in %s", (mode) => {
  const { "color-scheme": scheme, ...fromResolver } = resolverBlock[mode];
  expect(scheme).toBe(mode);
  expect(fromResolver).toEqual(perModeBlock[mode]);
  expect(Object.keys(fromResolver).sort()).toEqual(check(sources).names[mode]);
});

it("writes sizes in rem", () => {
  expect(first).not.toMatch(/\dpx\b/);
});

it("is byte-identical on a second run", () => {
  expect(second).toBe(first);
});

it("lists every token file in the resolver", () => {
  expect(refs.sort()).toEqual(sources.map((s) => s.file));
});
```

`refs` is every `$ref` in the resolver file that ends in `.tokens.json`.

- [ ] **Step 3: Run it to see it fail**

Run: `pnpm test packages/tokens/test/build.test.ts`
Expected: FAIL, no config and no resolver file.

- [ ] **Step 4: Write the resolver, plugin module and config**

Take all three from the spike. Changes: `$ref` paths are relative to `tokens/`, `outDir` is `./dist/`, the attribute is `data-kx-theme`, and there is no `MODE` variable. The `permutations` stay in `terrazzo.config.js`. Add the `build` script and the export to `package.json`, and `.build-test-*/` to `.gitignore`.

- [ ] **Step 5: Run the test and the other checks**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`
Expected: all pass.

- [ ] **Step 6: Check the CSS in Chrome**

In the scratchpad, make a page that links a copy of `tokens.css` and also loads it inside one open shadow root, served over localhost. Read the computed `--kx-color-surface-canvas` on `<html>` and inside the shadow root, with and without `data-kx-theme="dark"` on `<html>` and on the shadow host.
Expected: each follows its own host's attribute, and dark differs from light.

- [ ] **Step 7: Commit**

`Build the token CSS from a resolver file (#9, #10)`

### Task 2: Run the build from the root and in CI, and record it

**Files:**
- Modify: `package.json`, `.github/workflows/ci.yml`, `CONTRIBUTING.md`, `packages/tokens/README.md`, `docs/decision-record.md`

**Interfaces:**
- Consumes: the `build` script from Task 1.
- Produces: root script `"build": "pnpm -r build"`.

- [ ] **Step 1: Add the root script and the CI step**

`- run: pnpm build` goes after `- run: pnpm test`. Add `pnpm build` to the command list in `CONTRIBUTING.md`, in the same order.

- [ ] **Step 2: Update the tokens README**

Replace "Nothing here is built into CSS yet" and describe: `pnpm build` and its output, the resolver file, the `data-kx-theme="dark"` attribute and where it goes, light as the default whatever the OS says, loading the CSS only into the page or the outer shadow root, rem following the host page's root font size in an overlay (#15), and running `pnpm test` before building.

- [ ] **Step 3: Update the decision record**

D15 becomes Decided, both in the "Modes" paragraph and in the index: modes are a resolver file, done in #10. Record `data-kx-theme` in the "Shadow roots need a different selector" bullet. Remove the open question about when to move to a resolver file, and fix the count of open questions.

- [ ] **Step 4: Verify from a clean state**

Run: `rm -rf packages/tokens/dist && pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`
Expected: all pass and `packages/tokens/dist/tokens.css` exists.

- [ ] **Step 5: Commit**

`Run the token build in CI and record the dark mode attribute (#9, #10)`
