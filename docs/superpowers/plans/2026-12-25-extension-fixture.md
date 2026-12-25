# Extension Fixture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A hostile host page and a real extension that mounts a shadow root on it, run with one command (#15).

**Architecture:** Everything lives in `fixtures/extension`. esbuild bundles a Manifest V3 content script into `dist/`, and Node scripts serve the page and drive Playwright's Chromium with that folder loaded. The headless check is the test.

**Tech Stack:** pnpm workspace, TypeScript, esbuild 0.28.2, Playwright 1.66.1, Node 24.

**Spec:** `docs/superpowers/specs/2026-12-25-extension-fixture-design.md`

## Global Constraints

- Node 24 LTS. Versions are pinned exactly. The package stays private and keeps its `typecheck` script.
- The extension matches `http://127.0.0.1/*` only. The server listens on 127.0.0.1, on a free port.
- No Lit, no custom element registration, no leak fixes, menus or focus work (all #16).
- `tokens.css` goes into the shadow root only, through `adoptedStyleSheets`.
- No shelling out from the new scripts (see #43).
- Work on branch `fixture-15`. Commits are one plain sentence starting with a verb, ending `(#15)`.

## Review Focus

- The content script throws: the check fails and prints the page's console errors, not only a timeout.
- A token is missing and both themes read empty: the check fails (two empty strings are not a pass).
- The page stops being hostile after an edit: the check fails.
- `customElements` is missing: the check still passes and says so.
- `dist/` is missing or stale: both root commands build first.

---

### Task 1: An extension that mounts a shadow root, with a check

**Files:**
- Create in `fixtures/extension/`: `manifest.json`, `host/index.html` (plain for now), `src/content.ts`, `src/panel.css`, `src/css.d.ts`, `scripts/build.js`, `scripts/browser.js`, `scripts/check.js`
- Delete: `fixtures/extension/src/index.ts`
- Modify: `fixtures/extension/package.json`, root `package.json`, `pnpm-lock.yaml`

**Interfaces:**
- Produces: `launch({ headless: boolean }): Promise<{ context, page, errors: string[], close(): Promise<void> }>` in `scripts/browser.js`. It serves `host/index.html`, calls `chromium.launchPersistentContext` on a temporary profile with `channel: "chromium"`, `--disable-extensions-except=<dist>` and `--load-extension=<dist>`, collects page errors and console errors into `errors`, then opens the page. `close()` closes the browser and server and removes the profile.
- Produces: the DOM contract. The host is `<kx-fixture-host>` (never registered) appended to `body`, with an open shadow root containing `section.panel` (an `h2`, a `p`, a `button`). After mounting, the host has `data-kx-custom-elements="true"|"false"`, from `Boolean(window.customElements)`.

- [ ] **Step 1: Branch and commit the spec and plan**

```bash
git switch -c fixture-15
git add docs/superpowers/specs/2026-12-25-extension-fixture-design.md docs/superpowers/plans/2026-12-25-extension-fixture.md
git commit -m "Design the extension fixture (#15)"
```

- [ ] **Step 2: Add dependencies and scripts**

In the fixture package: `"@kontexture/tokens": "workspace:*"`, `esbuild` `0.28.2` and `playwright` `1.66.1` as dev dependencies. Scripts: `build` (`node scripts/build.js`), `check` (`node scripts/check.js`), keep `typecheck`. Root script: `"fixture:check": "pnpm build && pnpm --filter @kontexture/fixture-extension check"`.

Run: `pnpm install && pnpm --filter @kontexture/fixture-extension exec playwright install chromium`
Expected: both succeed.

- [ ] **Step 3: Write `scripts/browser.js` and the failing `scripts/check.js`**

`check.js` calls `launch({ headless: true })`, waits up to 5s for `kx-fixture-host[data-kx-custom-elements]` (state `attached`), and exits 1 with a message and `errors` on any failure:

```js
const light = await token(); // computed --kx-color-surface-panel on .panel in the shadow root
await setDark(); // data-kx-theme="dark" on the host
const dark = await token();
assert.ok(light, "token did not resolve in light");
assert.ok(dark, "token did not resolve in dark");
assert.notEqual(dark, light, "data-kx-theme did not change the token");
assert.deepEqual(errors, []);
console.log(`window.customElements in the content script: ${exists ? "present" : "missing"}`);
```

- [ ] **Step 4: Run it to see it fail**

Run: `pnpm fixture:check`
Expected: FAIL, waiting for `kx-fixture-host` (nothing builds an extension yet).

- [ ] **Step 5: Write the manifest, content script, panel CSS and build**

`build.js` empties `dist/`, bundles `src/content.ts` to `dist/content.js` (`format: "iife"`, `loader: { ".css": "text" }`) and copies `manifest.json`. `content.ts` imports `@kontexture/tokens/tokens.css` and `./panel.css` as strings and makes one `CSSStyleSheet` from each. `panel.css` uses semantic tokens only.

- [ ] **Step 6: Run the check, then prove it can fail**

Run: `pnpm fixture:check`
Expected: PASS, and the `customElements` line prints. Note the answer.

If `adoptedStyleSheets` throws from the content script, stop and report it: the spec names that method, and Lit depends on it.

Then remove the tokens sheet from `adoptedStyleSheets`, run again, expect FAIL "token did not resolve in light", and restore it.

- [ ] **Step 7: Verify and commit**

Run: `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test`
Expected: all pass.

```bash
git add fixtures/extension package.json pnpm-lock.yaml
git commit -m "Add an extension fixture that mounts a shadow root (#15)"
```

### Task 2: Make the host page hostile

**Files:**
- Modify: `fixtures/extension/host/index.html`, `fixtures/extension/scripts/check.js`

**Interfaces:**
- Consumes: `launch` and the check from Task 1.
- Produces: `<p id="probe">` in the page body, outside the extension, for reading what the page's CSS does.

- [ ] **Step 1: Add the failing assertions**

```js
assert.equal(root.fontSize, "10px");
assert.equal(probe.boxSizing, "content-box");
assert.match(probe.fontFamily, /Comic Sans MS/);
assert.equal(probe.textTransform, "uppercase");
```

- [ ] **Step 2: Run to see them fail**

Run: `pnpm fixture:check`
Expected: FAIL on the root font size.

- [ ] **Step 3: Write the hostile CSS**

Rules on `html`, `*`, `div`, `section`, `h2`, `p` and `button`, some `!important`: the values above, plus odd color, line height and letter spacing, large margins and borders, and a fixed overlay strip with `z-index: 2147483647`. No rule hides elements. Include some ordinary page content so leaks outward are visible by eye.

- [ ] **Step 4: Run to see it pass**

Run: `pnpm fixture:check`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add fixtures/extension
git commit -m "Make the fixture's host page hostile (#15)"
```

### Task 3: One command, CI and docs

**Files:**
- Create: `fixtures/extension/scripts/start.js`
- Modify: `fixtures/extension/package.json`, root `package.json`, `.github/workflows/ci.yml`, `README.md`, `CONTRIBUTING.md`, `fixtures/extension/README.md`

**Interfaces:**
- Consumes: `launch({ headless: false })`.

- [ ] **Step 1: Add `pnpm fixture`**

`start.js` launches headed, prints the URL and the `customElements` answer, and on browser close calls `close()`. Package script `start`; root script `"fixture": "pnpm build && pnpm --filter @kontexture/fixture-extension start"`.

Run: `pnpm fixture`
Expected: Chromium opens on the hostile page with the panel mounted. Closing the window ends the command.

- [ ] **Step 2: Add the CI steps** after `pnpm build` in the `check` job

```yaml
      - run: pnpm --filter @kontexture/fixture-extension exec playwright install --with-deps chromium
      - run: pnpm --filter @kontexture/fixture-extension check
```

- [ ] **Step 3: Update the docs**

Fixture README: the two commands, the one-time browser install, what the check asserts and the `customElements` result. Root README: add both commands, say CI runs the fixture check, and drop "empty shells" for this package. CONTRIBUTING: add `pnpm fixture:check` to the pre-PR list.

- [ ] **Step 4: Verify and commit**

Run: `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm fixture:check`
Expected: all pass.

```bash
git add fixtures/extension package.json .github/workflows/ci.yml README.md CONTRIBUTING.md
git commit -m "Run the extension fixture with one command and in CI (#15)"
```

- [ ] **Step 5: Record the finding on #16**

Comment on issue #16 with the `customElements` result, the Chromium version it was seen on, and how to reproduce it (`pnpm fixture:check`).
