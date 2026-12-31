# Writing a component

How a Kontexture UI component is built (D19, #21). The pattern comes from Button. Start by copying
[`src/template`](src/template), a small toggle button that is typechecked and tested like any other
component.

## Files

For a component called `Thing`:

| File                         | Holds                                                 |
| ---------------------------- | ----------------------------------------------------- |
| `src/thing/thing.ts`         | The class, `KxThing`                                  |
| `src/thing/styles.ts`        | Its styles, as Lit's `css`                            |
| `src/thing/define.ts`        | Registers `kx-thing`, unless it is already registered |
| `src/thing/thing.stories.ts` | Its states, for Storybook and axe                     |
| `test/thing.browser.test.ts` | Its tests                                             |

Export the class from `src/index.ts`, and add `./thing/define` to `exports` in `package.json`.
Importing a class must not register anything.

## Naming

- Tags are `kx-thing`, classes `KxThing`, events `kx-change`.
- Attributes are lowercase, with hyphens. Properties are the same names in camel case.
- Use the native name where a native control has one: `disabled`, `value`, `name`, `type`.

## Base class

A control extends `FormElement` (`src/shared/form-element.ts`). It gives:

- form association, and still works where `attachInternals` throws
- `disabled`, from the attribute or a fieldset (`isDisabled`)
- a `name` property that writes the attribute, which is what a form reads
- `click()` that does nothing while disabled
- `focus()` that works straight after insertion
- rendering on connect, so the element has its size at once
- `outsideName()`, the name from `aria-labelledby`, `aria-label` or `<label>`

A text control extends `KxInput` (`src/input/input.ts`), as Field does, and renders `renderControl()`.

A component that is not a control, such as Panel, extends `LitElement`.

## Properties

- **The attribute holds the state.** The getter reads it and the setter writes it at once, using
  `write()` or `toggleAttribute()`. Do not use `reflect: true`: it writes late, which loses values on
  `cloneNode()` and left a disabled button stuck.
- An unknown or missing value reads as the default (`oneOf()`). Do not write the default back.
- List each accessor in `static properties` as `replayed`, so a value set before definition is kept.
- List each attribute in `observedAttributes`, after `...super.observedAttributes`.
- Text the user types is the exception, and works as on a native input. The `value` attribute, also
  `defaultValue`, is only the starting value. `value` is the current text, held in a private field,
  and neither typing nor setting it writes an attribute. See Input.
- No decorators, and no class fields for anything listed in `static properties`.

## Events

- Use the native event where one exists, such as `click`.
- Otherwise dispatch a `kx-` `CustomEvent` that bubbles, is `composed` and has a `detail` object.
  Export a type for the detail.
- Fire it for what the user does, not when a caller sets a property.

## Rendering

- Put a native control in the shadow root, and let the browser handle keyboard, focus and state.
- Copy `disabled`, `title` and `outsideName()` onto it.
- Read `--kx-` semantic tokens only. Keep `:host([hidden])` and the `:focus-visible` ring.
- Use `min-height`, not `height`, so text can grow.

## Forms

- A value goes to `internals.setFormValue()` as soon as it changes, not on render.
- `formResetCallback()` goes back to how the element was when first connected. A text control goes
  back to its `value` attribute as it is now, as a native input does.
- Pass `null` as the second argument of `setFormValue()` for a secret, so the browser does not save
  it.
- A button inside a shadow root cannot submit a form outside it. Call `requestSubmit()` yourself, a
  task after the click, so a caller's `preventDefault()` still cancels it. See Button.
- Do the same for any action a caller should be able to cancel. A toggle, like the template, acts at
  once, as a checkbox shows its new state at once.

## Accepted limits

- A custom element cannot be a form's submitter, so `event.submitter` is null and a button's `name`
  and `value` are not sent (#61). Revisit when a form needs several submit buttons.
- Pressing Enter in a text field does not treat `kx-button` as the submit button.
- Overlays have no form association. See the
  [shadow-root spike](../../docs/spikes/2026-12-26-shadow-root-spike.md).
- A label added some time after the element is picked up only when it next takes focus.
- An element upgraded without being connected does not apply earlier properties until it is
  (#65).

## Tests

Test what a user or caller can observe: defaults, keyboard, focus, disabled, forms, events, the
outside name, semantic tokens only, and `expectNoViolations()` (`test/a11y.ts`), which runs axe in
light and dark. Await `updateComplete` before reading the inner control after a change.

Add a story for every variant, size and state, with a `render` that returns `html` and an
`import "./define"`. `pnpm test` runs each story in light and dark and fails on an axe violation.
Stories show states; behaviour is tested in the test file. A story also fails if it renders nothing,
uses an element that was never registered, or has text the same colour as its background.

Hover, pressed and focus are not shown, so axe does not check them. If a test run fails with "Vite
unexpectedly reloaded a test" after you add an import to a story, run it again.
