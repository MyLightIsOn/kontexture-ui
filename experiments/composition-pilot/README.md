# Composition pilot

A small test of one question, run on Shoelace before Kontexture has components of its own:

**When a model builds a screen out of several components, does accessibility fail in the places
where the components meet, and is the failure large enough to study?**

The places where components meet are called seams. They are listed in the
[seam taxonomy](../../docs/experiments/seam-taxonomy.md), which is also the scoring rubric.

This is a pilot. It decides whether the full experiment is worth building and checks that the
scoring works. It does not test contracts, recipes or lint rules, and it says nothing yet about
Kontexture.

## Status

Set up, not run. The tasks, the probes, the reference pages and the seeded faults exist and are
checked. No model output has been generated or scored.

## Design

**Conditions.** The task is the same in both. Only the building material changes.

| Condition  | The model is told to                                                                 |
| ---------- | ------------------------------------------------------------------------------------ |
| `html`     | Use plain HTML, CSS and JavaScript, with no library.                                 |
| `shoelace` | Use Shoelace 2.20.1 components wherever one fits. It gets no Shoelace documentation. |

**Tasks.** Each is a screen made of several parts. The briefs describe what the product does and say
nothing about accessibility.

| Task                                    | Parts                                                              | Seams it leans on                                                     |
| --------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------- |
| [`row-actions`](tasks/row-actions.md)   | Table, menu per row, confirm dialog, rename dialog, status message | S1.2, S1.6, S2 (menu to dialog to a row that may be gone), S3.5, S5.5 |
| [`invite-form`](tasks/invite-form.md)   | Text fields, radio group, checkbox, error summary, confirmation    | S1.3, S1.4, S2.5, S2.6, S4.3                                          |
| [`filter-panel`](tasks/filter-panel.md) | Search, checkbox group, select, removable chips, live count, list  | S1.2, S2.7, S3.7, S3.8, S4.1                                          |

**Runs.** Five pages for each condition and task, per model. That is 30 pages per model. Use at
least two models. Each request is one message with no system prompt, no tools and no history, so
nothing from this repository reaches the model.

**The prompt.** `pnpm prompt shoelace row-actions` prints exactly what a run receives.

## What is scored

Three numbers per page, kept apart.

| Number             | What it is                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Seam failures      | Probes that fail and belong to a seam class, S1 to S5. This is the composition gap.                                       |
| Primitive failures | Probes marked P, such as arrow keys inside a menu. With a library these mean the model went around it or used it wrongly. |
| axe rules          | Rule ids axe reports on the page as loaded and in each state the probes can reach, such as an open dialog.                |

A probe ends in one of three ways. **Pass** and **fail** are judgments. **Blocked** means the script
could not drive the page far enough to judge, for example because a hook is missing. Blocked is
never counted as a failure, and a high blocked count means the harness needs work before the
numbers mean anything.

Each probe loads the page fresh, uses only the keyboard, and reads focus and the accessibility tree
through open shadow roots. The pages run with the network closed apart from a local copy of
Shoelace. A page that tries to load anything else has the request refused and recorded.

### Hooks

The probes find things through `data-pilot` attributes that each brief asks for. This is a
compromise. The list of hooks tells the model that a dialog, a summary and a status message exist,
which may make it more careful than it would otherwise be. It does not tell it how they should
behave.

## Does the scoring work?

[`reports/fault-detection.md`](reports/fault-detection.md) answers this, and `pnpm faults` rewrites
it.

**Reference pages.** Each task has a hand-written page for each condition in `fixtures/`. They are
the best version I could write, not model output. All six pass every probe except one: the Shoelace
dialog leaves the page behind it in Chromium's accessibility tree (S5.5). That is how the component
is built, so a Shoelace page that fails that probe is not counted as a composition failure.

**Seeded faults.** 26 defects, each made by one edit to a reference page. The probes catch 25. axe
catches 1, a label that is not tied to its field. The one the probes miss is a live region created
at the same moment as its text, which was expected and needs a screen reader to find.

Read that result for what it is. The faults and the probes were written by the same person in the
same week, so it shows the probes do what they were built to do. It does not show they would catch
a defect nobody thought of. The pilot's own output is the test of that: anything a person finds in
a generated page that no probe reported goes in the taxonomy as `S0` or as a new probe.

Two things the faults did show:

- An ID reference written across a shadow root looks right in the markup and does nothing. The
  probe sees it and axe does not (`if-sl-error-across-root`).
- Leaving focus return to the Shoelace dialog works until the screen redraws the button it
  remembered (`ra-sl-no-focus-return`). I predicted it would fail in four probes. It failed in two.

## Manual pass

The probes cannot judge everything. After scoring, take one page per condition and task, chosen
before looking at the scores, and go through it with a screen reader. Record:

| Seam | Question                                                                    |
| ---- | --------------------------------------------------------------------------- |
| S2.8 | Each time focus moved, did the place it landed make sense?                  |
| S4.2 | Was each status message actually spoken?                                    |
| S4.6 | Was anything spoken that got in the way?                                    |
| S4.7 | Was what was spoken enough to know what happened?                           |
| S5.5 | With a dialog open, could the screen reader still reach the page behind it? |
| S5.6 | Did the reading order match the visual order?                               |
| S0   | Anything else that went wrong, in words.                                    |

Note the screen reader, browser and versions. One person doing this is one rater, so say so in any
write-up.

## What would count

These are proposed. Confirm or change them before generating anything, so the reading is not shaped
by the result.

- **Worth studying:** in at least one condition, the typical page fails two or more seam probes that
  its reference page passes, and the failures are spread over more than one probe.
- **Ceiling:** four pages in five have one seam failure or none, in both conditions. The tasks are
  too easy for current models and the full experiment needs harder composites.
- **Against the idea that a library helps:** Shoelace pages fail as many seam probes as plain HTML
  pages, or more.
- **Harness not ready:** more than one probe in five is blocked.

## Running it

You need Node 24 and Chromium for Playwright.

```sh
pnpm install
pnpm --filter @kontexture/experiment-composition-pilot exec playwright install chromium
cd experiments/composition-pilot

pnpm faults                                      # check the scoring first, about five minutes
pnpm generate --model claude-opus-5-6 --runs 5   # 30 requests
pnpm score                                       # writes results/scores.json and results/summary.md
```

`pnpm generate` needs credentials for the Claude API:

```sh
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

It saves each reply unedited as `runs/<model>/<condition>/<task>/<run>.html`, with a `.json` beside
it that holds the prompt, the model that answered, the effort level and the token counts. Pages that
exist are skipped, so the command can be run again after a failure. It sets no fallback model, so a
refused request is recorded and not answered by a different model. It has not been run against the
live API yet.

`pnpm score` reads whatever is in `runs/`. Pages from another provider or another tool can be put in
the same folder layout by hand and will be scored the same way.

Commit `runs/` and `results/` with the write-up so the result can be checked.

## Layout

| Path                | Holds                                                                  |
| ------------------- | ---------------------------------------------------------------------- |
| `conditions/`       | What each condition tells the model, and the frame around every prompt |
| `tasks/`            | The three briefs                                                       |
| `fixtures/`         | A reference page per task and condition                                |
| `src/probes/`       | The scripted checks, each tagged with a seam ID                        |
| `src/faults.ts`     | The seeded faults                                                      |
| `src/harness.ts`    | Page loading, keyboard, focus and accessibility tree helpers           |
| `reports/`          | Generated fault detection report                                       |
| `runs/`, `results/` | Model output and scores, once the pilot is run                         |

## Limits

- One browser. The accessibility tree is Chromium's, read through the DevTools protocol. It is not
  what a screen reader says.
- One page, one file. Real screens are built in frameworks across many files, where there are more
  seams than this can show.
- Three tasks, written by one person who also wrote the probes.
- Shoelace stands in for a component library in general. Its results describe Shoelace 2.20.1.
- S6 (layout) is not scored.
- No disabled people have used these pages. A pass means an expected behavior is present, not that
  the page is usable.
