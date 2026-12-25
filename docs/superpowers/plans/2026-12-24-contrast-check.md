# Contrast Check Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every contrast pair is checked in both modes by `pnpm test`, and listed in a committed report (#7).

**Architecture:** A pure module computes the results and renders the report. A test enforces both, and a small script writes the report.

**Tech Stack:** Node 24 (runs `.ts` files directly), TypeScript, Vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-24-contrast-check-design.md`

## Global Constraints

- `src/contrast.ts` may import only types from other source files. Node runs it directly and cannot resolve extensionless imports.
- Ratios come from the colour's sRGB `components` (`"none"` is 0), not from `hex`. This reproduces the v0.1 report.
- A required pair passes when the unrounded ratio is at least `minRatio`.
- 50 required pairs and 4 informational pairs, in each of light and dark.
- `pnpm build` stays unchanged.
- Commit messages: one plain sentence starting with a verb, ending in `(#7)`.

## Review Focus

- A required pair has a missing or mistyped `minRatio`: it fails, not passes. (Task 1)
- A pair points through an alias loop: an error, not a hang. (Task 1)
- A ratio of 4.496 against 4.5 fails and does not print as 4.50. (Task 2)
- Someone edits a colour and forgets the report: the failure says to run `pnpm report`. (Task 2)
- `pnpm report` with a failing pair still writes the report, with that row marked. (Task 2)

---

### Task 1: Compute and enforce the ratios

**Files:**
- Create: `packages/tokens/src/contrast.ts`, `packages/tokens/test/contrast.test.ts`
- Modify: `packages/tokens/src/index.ts`

**Interfaces:**
- Consumes: `Source` (type) from `./check`, `loadSources(dir)` from `./load`.
- Produces:

```ts
export interface Pair { id: string; foreground: string; background: string; minRatio?: number; wcag?: string }
export interface Manifest { pairs: Pair[]; informational: Pair[] }
export interface PairResult extends Pair { ratio?: number; error?: string; passes: boolean }
export interface ModeResult { required: PairResult[]; informational: PairResult[] }
export function checkContrast(sources: Source[], manifest: Manifest): { light: ModeResult; dark: ModeResult };
```

Each mode loads every source except the other mode's file. `error` is set, and `passes` is false, when a path is missing, aliases loop, a colour has `alpha` below 1 or a `colorSpace` other than `srgb`, or a required pair has no numeric `minRatio`.

- [ ] **Step 1: Write the failing tests**

Fixtures are in-memory sources. Tests:

- black on white and white on black both give `ratio` close to 21 and pass at 4.5;
- `#777777` on white (components `0.466667`) gives 4.48 to two places and fails at 4.5;
- each error case above gives `passes: false` and an `error` naming the path;
- on the real files: each mode has 50 required and 4 informational results, `required.filter((r) => !r.passes)` equals `[]`, and no result has an `error`.

- [ ] **Step 2: Run** `pnpm test packages/tokens/test/contrast.test.ts`. Expected: FAIL, no module.

- [ ] **Step 3: Implement** `checkContrast`, and export the module from `index.ts`. Relative luminance uses the sRGB curve with the 0.04045 threshold; the ratio is `(hi + 0.05) / (lo + 0.05)`.

- [ ] **Step 4: Run** `pnpm test && pnpm typecheck && pnpm lint && pnpm format:check`. Expected: all pass.

- [ ] **Step 5: Commit** `Check the contrast pairs in both modes (#7)`

### Task 2: Write the report and keep it current

**Files:**
- Create: `packages/tokens/build/report.js`
- Modify: `packages/tokens/src/contrast.ts`, `packages/tokens/test/contrast.test.ts`, `packages/tokens/package.json`, `package.json`, `packages/tokens/reports/validation-report.md`, `packages/tokens/README.md`, `CONTRIBUTING.md`, `docs/decision-record.md`

**Interfaces:**
- Consumes: `checkContrast` from Task 1; `check(sources).findings` from `src/check.ts`.
- Produces: `renderReport(results: { light: ModeResult; dark: ModeResult }, structuralPass: boolean): string`. Scripts: `report` in the tokens package (`node build/report.js`), and root `"report": "pnpm -r report"`.

The layout is the current report's, minus the `Generated` and `Source file hash` lines. Ratios have two decimals. A failing row says `FAIL`, and its ratio is rounded down. A row with an error shows the error in place of the ratio.

- [ ] **Step 1: Write the failing tests**

- a result with ratio `4.496` and `minRatio` 4.5 renders `| 4.49 | FAIL |`;
- an informational row renders `informational` with an empty result cell, whatever its ratio;
- the header counts failures: `Contrast pairs: 50 checked per mode, 0 failing.` on the real files;
- the committed report equals `renderReport(...)` for the real files, with the assertion message `Run pnpm report and commit the result`.

- [ ] **Step 2: Run** the test file. Expected: FAIL, `renderReport` is not exported.

- [ ] **Step 3: Implement** `renderReport` and `build/report.js`, which writes the report and exits 0 whether or not pairs fail.

- [ ] **Step 4: Run** `pnpm report`, then `git diff packages/tokens/reports`. Expected: only the two header lines are removed; every ratio is unchanged.

- [ ] **Step 5: Update the docs.** README: check 4 is automated, how to run `pnpm report`, and that `pnpm build` does not check contrast. `CONTRIBUTING.md`: run `pnpm report` after changing colours. Decision record: in the line "Every pair in the contrast manifest meets its minimum in both modes", or beside it, say CI enforces this (#7).

- [ ] **Step 6: Try a failure.** Temporarily change a light text colour to a pale one, run `pnpm test` (expected: FAIL, naming the pair) and `pnpm report` (expected: the row says FAIL), then restore both files with `git checkout`.

- [ ] **Step 7: Run** `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`. Expected: all pass.

- [ ] **Step 8: Commit** `Generate the contrast report and check it is current (#7)`
