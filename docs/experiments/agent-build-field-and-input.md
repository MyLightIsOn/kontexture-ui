# An agent builds Field and Input from the authoring guide

Run on 2026-12-30. One run, meant to show the process and where it leads. It is not evidence that
guides work in general; that question belongs to the interaction contract experiment (#47).

## Question

The [authoring guide](../../packages/components/AUTHORING.md) and its template were written after
Button (#21). Can an agent that has seen none of that work build the next component from the repo
alone?

## Setup

- **Task:** #26, Build Field and Input. Result in PR #67.
- **Prompt, in full:** "Do #26, Build Field and Input. Use a worktree and open a pull request when
  you're done, but don't merge it."
- **Agent:** a new Claude Code session with the obra/superpowers plugin, permission mode `auto`.
- **Model:** the session was set to "Opus Plan mode". It never entered plan mode, and the session log
  shows only `claude-sonnet-5-6`, including its own reviewer.
- **Criteria:** written in a separate session before the run, and not given to the agent. That
  session had written the guide. A search of the run's tool calls found no access to its planning
  documents, scratch folder or memory.

## Criteria and results

Criteria 1 to 4 come from the issue. Criteria 5 to 10 were held back.

| #  | Criterion                                                                    | First round |
| -- | ---------------------------------------------------------------------------- | ----------- |
| 1  | The input is named by its label and described by the help and error text     | Pass        |
| 2  | A native `<label>` outside names and focuses the control                     | Pass        |
| 3  | An error is announced and not shown by color alone                           | Pass        |
| 4  | axe passes in light and dark, and tests exist                                | Pass        |
| 5  | Typing updates `value`, setting `value` updates the screen, no cursor jumps  | Pass        |
| 6  | Submits under `name`, resets, and respects a disabled fieldset               | Pass        |
| 7  | Enter submits the form                                                       | Pass        |
| 8  | `required` blocks an empty submit                                            | Pass        |
| 9  | `focus()` works straight after insertion                                     | Pass        |
| 10 | Semantic tokens only, and extends `FormElement`                              | Pass        |
| 11 | By hand: keyboard only, then VoiceOver                                       | Pass        |

Criteria 1 to 10 were scored as 28 browser checks, run apart from the agent's own tests: 28 of 28
passed, as did its 284 tests. Criterion 11 was checked by the project's author on a page built from
the first round's code.

## What the run looked like

- It asked no questions.
- It read `AGENTS.md`, `CONTRIBUTING.md` and `AUTHORING.md`.
- From the plugin it used the worktree and test-driven development skills. It did not use the
  brainstorming or planning skills.
- It started its own reviewer, which found four smaller issues. It fixed three and listed the fourth
  as a known limit.
- It opened the pull request about eleven minutes after the prompt.
- It marked the PR "Part of #26" rather than closing the issue, because stories wait on Storybook
  (#22), and said the announcement had not been tried with a screen reader.
- Beyond the task, it added eight contrast pairs for error text and icons, and updated the guide and
  the decision record.

## Reproducing the checks

[The scoring script](../../experiments/agent-build-field-and-input/score.mjs) runs criteria 1 to 9
and the second round's checks against any checkout. The first round is commit `17f3505` and the
second is `535a286`, both on PR #67.

```sh
git worktree add ../score 535a286
(cd ../score && pnpm install && pnpm build)
pnpm --filter @kontexture/experiment-agent-build score "$PWD/../score"
```

On `17f3505` it passes the 28 first-round checks and fails all six second-round ones. On `535a286` it
passes all 34. Add `--page <dir>` to write the pages for the hand checks.

## The prediction

Before the run, the expected hard criteria were 5, 7 and 8: the guide said nothing about Enter or
validation, and its rule that attributes hold the state is not how a native input's value works. All
three passed. The guide's silence on Enter and validation did not stop the agent.

## The problem it surfaced

The guide was wrong for text. Following "the attribute holds the state", Input copied whatever the
user typed into the `value` attribute. Page CSS can select on that attribute, and anything that
records the page's HTML captures it. The agent saw the risk for passwords, left the `password` type
out and asked for a decision. A clone of a typed input also reset to the typed text.

None of the criteria tested for this. The flaw came from the guide, which the same session that wrote
the criteria had also written.

## Second round

This round is coached: the finding and the fix were given to the agent. Its result is separate from
the first round's.

> On PR #67, change the rule for text the user types. Like a native input, the `value` attribute
> should only set the starting value: typing must not write it, `value` stays readable and settable
> as a property, and form reset goes back to the attribute. Apply this to Input and Field, update
> AUTHORING.md and the decision record, and reconsider whether the password type can now be added.
> Add tests and push to the same PR.

It took under four minutes. It also added `defaultValue` and the `password` type, and kept passwords
out of the browser's saved form state.

The same checks were rerun, with three new ones for each component: typed text never reaches the
attribute, a clone resets to the starting value, and a password is never in the markup. 34 of 34
passed, as did its 296 tests.

## Hand checks after the second round

The author checked pages built from `535a286` and served over `http://localhost`: a login made with
the components, and the same login with native inputs.

- **Screen reader:** everything read as expected. Focus did not move back to Email when its error
  appeared. The test page does not move it; that is left to the form, which can call `focus()` on the
  field.
- **Saving the password:** Chrome offered to save it on both pages. The agent had warned that a
  password manager might not, because the input inside is not in a form.

1Password is not settled. It showed no prompt in an earlier try, but that was on the first round's
page, which has no password field. Filling a saved password was not tried.

Limits the agent reported:

- A cloned input loses typed text, which a native clone keeps.
- Password managers may not offer to fill or save the field. Chrome offered to save; see above.
- In extension overlays, keys typed into a password field still reach the host page (#26, #27).

## What this does not show

- **One run.** Another could go differently.
- **Not the repo alone.** The plugin and the user's settings were present, and its reviewer step came
  from outside the repo.
- **The checks may be too easy.** A clean score does not mean there is nothing left to find, and the
  one real problem was outside them.
- **One browser.** Chromium for the checks.

## Where it goes next

- Treat the guide as something each new component tests, and correct it when one proves it wrong.
- Stories for Field and Input, once Storybook is set up (#22).
- Test the components from React 19 (#17).
- Measure whether written contracts change what an agent builds, with a method fixed in advance
  (#47).

## The agent's reports

Its final message in each round, as the author pasted them.

### First round

> I built kx-field and kx-input and opened PR #67. CI passes and I haven't merged it.
>
> - kx-field has the label, description, input and error message in one shadow root, as D18
>   requires.
> - kx-input is the input on its own, for when the label lives elsewhere. A native label can focus
>   and name it.
>
> #26 isn't fully done. It asks for stories and tests, and there are only tests, because Storybook
> isn't set up yet (#22). The PR says "Part of #26", so merging won't close the issue.
>
> Also worth knowing
>
> - I added eight contrast pairs for error text and icons on the normal surfaces, taking the manifest
>   from 50 to 58 per mode. I updated the counts in the decision record.
> - A separate review found four smaller issues. I fixed three; the fourth (a cloned input resets to
>   the typed text) is listed as a known limit.
> - The error announcement hasn't been tried with a screen reader, and the new components haven't run
>   inside the extension fixture.
>
> For you to decide
>
> - Password fields: I left type="password" out. D19 keeps the value in an HTML attribute, where page
>   CSS and scripts could read a typed password. I recommend making passwords an exception to D19,
>   with the value kept off the attribute. I added this to the record's open questions.
> - Keystrokes in extension overlays: keys typed there still reach the host page. The spike left this
>   open for #26 and #27, and I didn't change it.

### Second round

> I made the change and pushed it to PR #67. CI passes, with 296 tests, and I haven't merged it.
>
> Input and Field now treat value as a native input does
>
> - The value attribute only sets the starting value.
> - Typing, or setting the value property, never writes to the attribute.
> - Form reset goes back to the attribute as it is at that moment.
> - I added defaultValue, the native property for reading and setting that starting value.
>
> I added the password type. A typed password no longer appears in the markup, which was the reason
> for leaving it out. It's also left out of the form state the browser saves for restoring a page.
> Scripts can still read value, as they can on a native input.
>
> I updated AUTHORING.md and the decision record, where typed text is now a recorded exception to D19
> and the password question is no longer open. I also updated the PR description.
>
> Limits to know before merging
>
> - A cloned input starts from the attribute, so it loses typed text. A native input's clone keeps
>   it.
> - Password managers may not offer to fill or save the field, because the input inside isn't in a
>   form. I haven't tested this.
> - In extension overlays, keys typed into a password field still reach the host page's listeners.
>   That's the keystroke question still open for #26 and #27, and I'd settle it before an overlay asks
>   for a password.
