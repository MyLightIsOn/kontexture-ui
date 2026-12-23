# Baseline CI (issue #2)

## Intent

Keep the repo honest from the first commit: nothing reaches `main` without passing the checks.

## Design

- One workflow, one job (`check`), on every pull request and on pushes to `main`: install with the
  locked versions, typecheck, lint, format check, test.
- Actions are pinned to commit SHAs. The token can only read the repo.
- Vitest at the root, with one real test: every workspace package is private and has a `typecheck`
  script, so `pnpm -r typecheck` cannot silently skip one.
- A ruleset on `main` requires a pull request and a passing `check`, with no approvals and no bypass.
- CI status badge in the README.

## Approaches

- **One real test (chosen).** The test run proves something from the first day.
- **Vitest with no tests allowed to pass.** Less code, but a check that checks nothing.
- **No test step until #6.** Leaves "tests" in #2 unmet.

## Not in scope

Playwright and axe (#23), token checks (#6, #7), releases (#33).
