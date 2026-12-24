# @kontexture/tokens: v0.1 tokens (draft)

Source tokens for Kontexture UI, written in the Design Tokens Community Group format (2025.10, a Final Community Group Report, not a W3C Standard). Terrazzo (D21) builds them into CSS.

## Files

| File                                 | What it holds                                                                                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tokens/primitive.color.tokens.json` | Color ramps with no meaning attached: `sand` and `slate` (13 steps), `blue`, `red`, `amber`, `green` (11 steps), plus `white`, `black` and four black alpha values. |
| `tokens/primitive.scale.tokens.json` | Space, size, radius, border width, duration, easing, font family, weight, size and line height.                                                                     |
| `tokens/semantic.base.tokens.json`   | Semantic tokens that do not change by mode: spacing roles, control sizes, radius, focus ring, typography roles, motion.                                             |
| `tokens/semantic.light.tokens.json`  | Semantic color and shadow tokens for light mode.                                                                                                                    |
| `tokens/semantic.dark.tokens.json`   | The same paths for dark mode.                                                                                                                                       |
| `tokens/kx.resolver.json`            | Which files make up each mode, in the DTCG resolver format. A new token file has to be listed here.                                                                 |
| `tokens/contrast-pairs.json`         | Foreground and background pairs with the minimum ratio each must meet in every mode.                                                                                |
| `reports/validation-report.md`       | Output of the last validation run, with every ratio.                                                                                                                |

## How the files combine

Each mode is the two primitive files, the base file, and one mode file, as listed in `tokens/kx.resolver.json`. The light and dark files define the same paths on purpose, so they never load together. Components read semantic tokens. They never read primitives.

## Build

Run `pnpm test` first, then `pnpm build` from the root. The output is `dist/tokens.css`, exported as `@kontexture/tokens/tokens.css`. The build on its own lets some broken input through, so the tests are what catch it. CI runs them in that order.

## Using the CSS

- Light values apply to `:root` and `:host`.
- For dark mode, set `data-kx-theme="dark"` on `<html>` in a page, or on the shadow host in an overlay. It has no effect on an element further in.
- Without the attribute you get light, even if the operating system is set to dark.
- Load the file into the page or the overlay's outer shadow root only. A component that loads it into its own shadow root resets itself to light inside a dark app.
- In an overlay, rem follows the host page's root font size, so a page that changes that size also resizes the overlay. This is not tested yet (#15).

## Rules

- Paths are lowercase and dot-separated: `color.action.primary.background.hover`. Segments may use hyphens.
- Semantic names describe a role. They never contain a hue or a mode.
- CSS names come from the path with a `--kx-` prefix: `--kx-color-action-primary-background-hover`.
- Figma names use the same path with slashes.
- Sizes are written in px. The build converts them to rem for CSS. Figma's DTCG import accepts px only.
- Colors use the spec's object form with a hex field so the files stay readable.

## Checks that must pass

1. Every alias resolves. No cycles. No type mismatches.
2. Light and dark define identical paths.
3. No two paths flatten to the same CSS name.
4. Every pair in `contrast-pairs.json` meets its minimum ratio in both modes.

`pnpm test` runs checks 1 to 3 on every pull request (`src/check.ts`). It also fails if a path is defined twice, in one file or in two that load together, if a colour's hex disagrees with its components, if a name is not lowercase letters and digits joined by hyphens, or if a file holds something it does not understand, such as `$ref` or an unknown `$type`.

Check 4 is not automated in this repo yet (#7). Its last run, when the tokens were generated, passed: fifty pairs per mode, and the tightest margin was 0.21 on control borders against the light canvas.

## Not captured as tokens

These are CSS rules, not token values.

- Turn on tabular numbers for tables and statistics (`font-variant-numeric: tabular-nums`).
- Turn off ligatures in the mono font (`font-variant-ligatures: none`).
- Mono text is set one pixel smaller than sans text at the same role.
- Reduced motion: remove movement and keep a fade of 100ms or less. Looping animations need a static alternative with text.

## Deliberately left out

Severity levels and AI colors are not in v0.1. Consuming apps will define them locally first. Bringing them into the system is planned as a worked contribution: proposal, core or extension decision, new primitives (purple, orange), contrast pairs, Figma update, release notes.

## Provisional

- Primitive ramp values were generated from lightness targets and have not been reviewed by eye in context.
- The shadow token uses literal sizes that are not on the spacing scale.
- Hover and pressed states for primary actions are untested in real components.
