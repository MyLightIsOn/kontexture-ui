# Baseline CI Implementation Plan

**Spec:** `docs/superpowers/specs/2026-12-23-baseline-ci-design.md`

1. `test/workspace.test.ts`: list packages with `pnpm -r list`, assert each is private and has a
   `typecheck` script. Watch it fail on a package without one.
2. Add `vitest` and `@types/node@24`, a root `tsconfig.json` for `test/`, and the `test` script.
3. `.github/workflows/ci.yml`, README badge and command row.
4. Verify from a fresh clone, review, push, open the pull request.
5. Once `check` passes on the pull request, add the ruleset on `main`. Merging is left to the owner.
