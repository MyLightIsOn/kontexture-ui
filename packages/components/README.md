# @kontexture/components

Web components for Kontexture UI. So far: Button (#20), and Input and Field (#26), built with Lit. The first build, without a
framework (#19), is kept in `src/button-vanilla` for comparison and is not exported.

`src/shared` holds the base class for form controls, and `src/template` the toggle button that new
components start from. Neither is exported.

## Button

Load the tokens once on the page, then register the element:

```ts
import "@kontexture/tokens/tokens.css";
import "@kontexture/components/button/define";
```

```html
<kx-button variant="primary">Save</kx-button>
```

| Attribute  | Values                                | Default     |
| ---------- | ------------------------------------- | ----------- |
| `variant`  | `primary`, `secondary`, `danger`      | `secondary` |
| `size`     | `sm` (28px), `md` (32px), `lg` (40px) | `md`        |
| `type`     | `button`, `submit`, `reset`           | `button`    |
| `disabled` | present or absent                     | absent      |

Unlike a native button, `type` defaults to `button`, so nothing submits by accident.

Name an icon-only button with `aria-label`, `aria-labelledby`, an outside `<label>` or `title`.

Lit renders a moment after a change. Await `button.updateComplete` before reading the inner button.
Attributes are written at once.

### Known limits

- Pressing Enter in a text field does not treat `kx-button` as the form's submit button.
- In extension overlays, Button clicks but does not submit or reset.
- A label added some time after the button is picked up only when the button next takes focus.
- A submit carries no submitter, so the button's `name` and `value` are not sent.

## Input and Field

`kx-field` is a text input with its label, description and error message. Use it unless the label has
to live somewhere else, where `kx-input` is the input on its own.

```ts
import "@kontexture/components/field/define";
import "@kontexture/components/input/define";
```

```html
<kx-field name="selector" label="Selector" description="A CSS selector" required></kx-field>

<label for="search">Search</label>
<kx-input id="search" type="search"></kx-input>
```

Set `error` to show a message and mark the input invalid, and clear it when the value is fixed. The
component does not do either by itself. The message is announced when it appears.

Both take these:

| Attribute      | Values                                              | Default |
| -------------- | --------------------------------------------------- | ------- |
| `value`        | text                                                | empty   |
| `type`         | `text`, `email`, `password`, `search`, `tel`, `url` | `text`  |
| `size`         | `sm` (28px), `md` (32px), `lg` (40px)               | `md`    |
| `name`         | text                                                | empty   |
| `placeholder`  | text                                                | empty   |
| `autocomplete` | as on a native input                                | empty   |
| `required`     | present or absent                                   | absent  |
| `readonly`     | present or absent                                   | absent  |
| `disabled`     | present or absent                                   | absent  |

`kx-field` adds `label`, `description` and `error`, all plain text.

`value` works as on a native input. The attribute, also the `defaultValue` property, is where the
input starts, and typing never changes it. The `value` property is the current text, to read or set,
and a form reset goes back to the attribute. Listen for the native `input` and `change` events.
Enter submits the form as it would from a native text field.

### Known limits

- A clone starts from the `value` attribute. A native input's clone also keeps the typed text.
- A `password` input is not inside a form, as far as a password manager can tell. Chrome offers to
  save it. Filling it, and other password managers, have not been checked (#69).
- A native form does not see the browser's own validation unless form association works, so not in
  extension overlays. There, pass values through `value` and `input`.
- Keys typed in an overlay still reach the host page's listeners.

## Writing a component

See [AUTHORING.md](AUTHORING.md).

## Tests

`pnpm storybook` shows every state of each component, from the `.stories.ts` file beside it.

`pnpm test` runs the tests and the stories in Chromium. `test/a11y.ts` runs axe on any markup in light and dark, and
`test/button.contract.ts` holds Button's tests, which run against both builds.
