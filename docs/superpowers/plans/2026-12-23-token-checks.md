# Token Checks Implementation Plan

**Spec:** `docs/superpowers/specs/2026-12-23-token-checks-design.md`

**Interfaces** (`packages/tokens/src`):
- `check(sources: Source[]): Result`, `Source = { file: string; data: unknown }`
- `Result = { findings: Finding[]; names: { light: string[]; dark: string[] } }`
- `Finding = { code; path: string; message: string }`, codes: `missing-target`, `cycle`,
  `type-mismatch`, `bad-value`, `css-collision`, `mode-mismatch`, `duplicate-path`, `unknown-input`
- `loadSources(dir: string): Source[]`

1. Write `test/check.test.ts`, one broken fixture per code, plus determinism. Watch it fail.
2. Write `src/check.ts` until it passes.
3. Write `test/tokens.test.ts` against the real files and `src/load.ts`.
4. Update the READMEs, verify from a fresh clone, review.

**Review Focus:** a broken file that yields no finding; output that changes with file or key order;
a valid DTCG form in these files rejected; a cycle or deep alias chain that hangs or repeats.
