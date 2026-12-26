# Shadow-root spike (issue #16)

Dec 26, 2026. Chromium 161.0.8219.4, Manifest V3, Lit 3.3.3, `@webcomponents/custom-elements` 1.6.1,
axe-core 4.14.1.

## Result

**D17 and D18 are confirmed.** Lit components with shadow roots work in a content script once a
polyfill supplies `window.customElements`. Two things do not carry over to overlays: native form
association, and `rem` sizing.

The same components ran on two surfaces of one hostile page: the content script (polyfill) and an
ordinary page script (native registry). Rerun everything with `pnpm fixture:check`. The components in
`fixtures/extension/src/spike` are disposable.

## Items

| Item | Content script | Plain page | Evidence (`scripts/checks/`) |
| --- | --- | --- | --- |
| No style leaks either way | Pass, with a reset | Not run | `leaks.js` |
| Tokens resolve, dark mode by attribute | Pass | Pass | `mount.js` |
| Sizes hold on a 10px root | **Fail** with rem, pass with scaled pixels | **Fail** (rem) | `sizing.js` (pins the rem failure on the plain page) |
| Menu surface keeps its styles | Pass | Not run | `menu.js` |
| Focus ring, order and return | Pass | Pass | `menu.js`, `field.js` |
| axe reports through shadow roots | Pass | Pass | `axe.js` |
| Native label targets a custom element | **Fail** | Pass, with label forwarding | `field.js` |
| Field keeps ARIA references valid | Pass | Pass | `field.js` |

## What was learned

- **Polyfill order.** It must be the first thing that loads apart from the code that records the
  native value, because Lit binds `HTMLElement` when it is evaluated. This comes from how the two
  libraries work; no check loads them in the other order.
- **Leaks.** Page selectors cannot match inside the overlay's root, but inherited properties arrive
  through the host. Without `all: initial` on a wrapper, the page's word spacing, text indent and
  italics reach the components. Setting only the properties you expect is not enough.
- **rem.** On the 10px page, 14px text rendered at 8.75px and 16px padding at 10px. The overlay now
  multiplies each token length by the computed size of `font-size: medium`, which follows the
  browser's font setting and ignores the page. The probe also sets its own font family: on a
  monospace page `medium` was 13px, not 16px. Checked at 12, 16 and 20px.
- **No form association under the polyfill.** `attachInternals` throws. A native label does not focus
  or name the input, and a native form gets no value. A Field that owns its label and a native input
  is unaffected. Accepted as the cost of the polyfill: overlays pass values through properties and
  events.
- **A native label does not name the inner input, even natively.** The label focused it and the value
  submitted, but its accessible name was empty until the component copied the text from
  `internals.labels`. Every control labelled from outside needs this.
- **Label forwarding counts as a pass** (accepted by the author on Dec 26, 2026). The association is
  native and only the name is missing, which the component closes without giving up Shadow DOM or the
  composition rule. The alternative was reopening D18. The reasoning and cost are in the decision
  record under D18.
- **Menu.** The native popover attribute puts the surface in the top layer, above the page's highest
  `z-index`.
- **Keys reach the page.** Typing in an overlay field, and using the Menu's keys, fires the page's
  `keydown` listeners.

## Limits

- Chromium only. No screen reader was used; names and descriptions come from Chromium's
  accessibility tree.
- The host page is hostile in CSS only. Hostile page scripts were not tested.
- The font setting is read once, at mount. A change while the overlay is open is not picked up.
  Browser zoom was not tested.
- The label text is copied when the input first renders and when it takes focus.
- The menu is placed and focused in the popover's `toggle` event, just after it appears. A Tab pressed
  before then would not close it.

## Follow-ups

- Publish the scaled-pixel tokens from `@kontexture/tokens`; the spike rewrites `tokens.css` itself.
- Decide whether components stop overlay keystrokes from reaching the page (#27, #26).
- Carry label forwarding into the component authoring pattern (#21, #26).
- React 19 seams (#17).
