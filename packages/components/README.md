# @kontexture/components

Web components for Kontexture UI. So far: Button, built without a framework (#19). The Lit rebuild
is #20.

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

### Known limits

- Pressing Enter in a text field does not treat `kx-button` as the form's submit button.
- In extension overlays, Button clicks but does not submit or reset.
- An outside label's text is read on connect and on focus.

## Tests

`pnpm test` runs them in Chromium. `test/a11y.ts` runs axe on any markup in light and dark, and
`test/button.contract.ts` holds Button's tests, written against the tag name.
