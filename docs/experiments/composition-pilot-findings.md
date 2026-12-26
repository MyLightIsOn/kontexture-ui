# Composition pilot: findings

Run on 2026-12-25. Setup and scoring are described in the
[pilot README](../../experiments/composition-pilot/README.md), and the seam classes in the
[seam taxonomy](seam-taxonomy.md).

## What was run

- Model: `claude-opus-5-6`, effort `medium`. All 30 replies came from that model and finished
  normally.
- 3 tasks, 2 conditions, 5 pages each.
- 34,175 input tokens and 185,442 output tokens.

## Result

| Condition | Pages | Seam failures | Blocked probes |
| --------- | ----- | ------------- | -------------- |
| `html`    | 15    | 0             | 0              |
| Shoelace  | 15    | 3             | 0              |

All 3 failures are `dialog-says-which` (S1.6) on the Shoelace row-actions task. The delete dialog is
named "Delete project" and has no description, so its name does not say which project will be
deleted. The other 2 pages for that task put the project's name in the dialog's label and pass.

One probe is left out as a reference baseline: `dialog-hides-page` on Shoelace row-actions, which the
reference page also fails.

axe reported `region` on all 5 plain HTML row-actions pages and `color-contrast` on 4 of the 5
Shoelace ones. Neither counts as a seam failure.

## Against the thresholds

The thresholds in the pilot README were proposed and had not been confirmed. The scores of a one-run
trial (6 of these 30 pages) had been seen before the other 24 pages were generated.

| Reading                  | Met | Why                                                  |
| ------------------------ | --- | ---------------------------------------------------- |
| Ceiling                  | Yes | Every page has 1 seam failure or none                |
| Worth studying           | No  | The typical page fails no seam probes                |
| Against a library helping | Yes | 3 failures against 0, all from one probe on one task |
| Harness not ready        | No  | No probe was blocked                                 |

## Reading

These tasks are too easy to show whether accessibility fails at the seams for this model. A full
experiment needs harder composites. This is not evidence that composition is safe in general.

## Changes to the harness during the run

The first two were found on reference or trial pages, and every number above was scored after all
three.

- `rename-enter` failed on macOS because `Control+a` does not select all there. The probes now use
  `ControlOrMeta+a`.
- `delete-announced` failed a page that announced through `sl-alert`, because live region text was
  read without following slots. A correct variant in `pnpm faults` now covers this.
- `pnpm score` now leaves reference baselines out of the counts and lists them.

## Not checked

- The passing pages have not been reviewed by hand, and none has been tried with a screen reader.
- The probes have not been run on Linux since these changes.
- `list-semantics` did not pass on the Shoelace filter panel reference page in one scoring run. It
  passed in later runs, and the cause was not found. It was counted in the numbers above.
