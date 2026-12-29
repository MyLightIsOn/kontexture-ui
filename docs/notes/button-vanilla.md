# Building Button in vanilla (#19)

Notes for comparing with the Lit rebuild (#20).

## What the browser did for free

With a native `<button>` inside the shadow root: Enter and Space, the pressed state for Space, focus
order, `disabled`, and naming from slotted content. `delegatesFocus` made the host act as the
focused element.

## What was written by hand

- **Attributes and properties.** A getter and setter for each, with unknown values reading as the
  default. CSS falls back the same way, because secondary is the unqualified rule.
- **Properties set before definition.** They sit on the instance and hide the accessor, so each one
  is deleted and set again on connect.
- **Keeping the inner button in step.** `disabled`, `title` and the name are copied across on change.
- **Forms.** The inner button cannot reach a form outside its shadow root, so the host is
  form-associated and calls `requestSubmit()` or `reset()` itself.
- **Cancelling.** A native button submits after every click listener has had a chance to call
  `preventDefault`. A custom element has no such step, so Button waits one task and then checks.
  Submit therefore happens slightly later than with a native button.
- **Disabled.** A disabled fieldset is reported through `formDisabledCallback` and combined with
  the element's own `disabled`. `click()` on the host had to be overridden, or it still fired.
- **Outside names.** A `<label>` or `aria-labelledby` points at the host, not the inner button, so
  the text is copied to `aria-label`. A `MutationObserver` on those elements keeps it current.
- **Styles.** One shared constructable stylesheet. The primary and danger rules are generated in a
  small function to avoid writing them twice.

## Known limits

- Pressing Enter in a text field does not treat `kx-button` as the form's submit button.
- Where `attachInternals` throws (extension overlays), Button clicks but does not submit or reset.
- A label added some time after the button is picked up only at the next focus. Watching for it
  would mean observing the whole page.
- A submit carries no submitter, so the button's `name` and `value` are not sent.
- Chromium only. No screen reader was used.
