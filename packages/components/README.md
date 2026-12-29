# @kontexture/components

Web components for Kontexture UI. So far: Button, built with Lit (#20). The first build, without a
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

## Writing a component

See [AUTHORING.md](AUTHORING.md).

## Tests

`pnpm test` runs them in Chromium. `test/a11y.ts` runs axe on any markup in light and dark, and
`test/button.contract.ts` holds Button's tests, which run against both builds.
