# Contrast check (issue #7)

## Intent

Every required colour pair is computed in both modes on every pull request, and one below its
minimum fails CI. Decisions D5 and D7.

## Design

- A contrast module in `packages/tokens/src` reads `tokens/contrast-pairs.json`, follows aliases
  and computes WCAG ratios from the sRGB components. `pnpm test` runs it.
- A pair also fails if a path does not exist, or a colour is transparent or not sRGB.
- The tests expect 50 required pairs and 4 informational ones.
- Informational pairs are reported and never fail anything.
- `reports/validation-report.md` stays committed. `pnpm report` regenerates it, and the tests fail
  if it is out of date. The date and file hash leave the header, so it changes only with results.
- `pnpm build` does not check contrast, so a colour that is being tried out can still be built.

## Approaches

- **Committed report (chosen).** A colour change shows its new ratios in the pull request.
- **Report generated in CI only.** No generated file to commit, but the run has to be opened to see
  what changed.

## Not in scope

New pairs, colour changes, contrast in components.
