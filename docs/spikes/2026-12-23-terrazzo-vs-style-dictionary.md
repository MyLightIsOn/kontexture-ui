# Terrazzo or Style Dictionary (issue #8)

Dec 23, 2026. Run on the v0.1 token files, unchanged.

## Result

**Terrazzo. D21 stands.** Both tools produce the same CSS from the per-mode files. Terrazzo wins on
modes and on how much broken input it stops.

Versions: `@terrazzo/cli` and `@terrazzo/plugin-css` 2.11.0, `style-dictionary` 5.8.1, Node 24.

## What was the same

- 240 custom properties per mode from each tool, with identical names that match the token paths.
- The same resolved values. The one difference is the quote marks around "JetBrains Mono". The
  comparison read `#rrggbb` and `rgb()` colors, and `ms` and `s` durations, as equal.
- 119 properties per mode kept as `var()` references.
- Byte-identical output on a second run.
- Neither converts px to rem as configured out of the box. Style Dictionary's `size/rem` kept the px
  unit on these DTCG values. Both needed custom code, including for the lengths inside shadows.

## Where they differed

| | Terrazzo | Style Dictionary |
| --- | --- | --- |
| Custom code for rem | A `transform` option, about 20 lines | Two registered transforms and an edited transform list, about 30 lines |
| Resolver file | Builds both modes in one run, same values as the per-mode builds | Wrote an empty `:root` block and reported success |
| Stock colors | `rgb()` percentages | Hex and `rgba()` |
| Stock durations | `100ms` | `0.1s` |
| Noise | None seen | Three "token collision" warnings per mode, from each file's `$description` |

Style Dictionary does not support the resolver module yet, according to
[issue #1590](https://github.com/style-dictionary/style-dictionary/issues/1590) and its
[DTCG page](https://styledictionary.com/info/dtcg/) (found by search, not tested beyond the build
above).

## Broken input

Each case was one deliberate fault. "Passes" means the build exited successfully.

| Fault | Terrazzo | Style Dictionary |
| --- | --- | --- |
| Missing alias target | Stops | Stops |
| Alias cycle | Stops | Stops |
| Alias to the wrong type | Stops | Passes |
| Dimension written as `"4px"` | Stops | Passes |
| Unknown `$type` | Passes, and leaves the token out | Passes |
| Same path in two files | Passes, last one wins | Passes, last one wins |
| Two paths with one CSS name | Passes, writes one of them | Passes, writes the name twice |
| Path missing from one mode | Passes | Passes |

The checks in `packages/tokens` (#6) cover all eight, so they have to run before the build (#9).

## For #9 and #10

- The `baseSelector` option used in the per-mode build is marked deprecated in favor of
  `permutations`, which was tested here with a resolver file. Consider doing #10 as part of #9.
- The dark selector below, `data-theme="dark"`, is a placeholder. #9 chooses the attribute name.

## Configs used

Terrazzo, per-mode files (run once per `MODE`):

```js
import { defineConfig } from "@terrazzo/cli";
import css from "@terrazzo/plugin-css";
import { transformCSSValue } from "@terrazzo/token-tools/css";

const mode = process.env.MODE;
const rem = (d) => ({ value: d.value / 16, unit: "rem" });
const file = (name) => `../tokens/${name}.tokens.json`;

export default defineConfig({
  tokens: ["primitive.color", "primitive.scale", "semantic.base", `semantic.${mode}`].map(file),
  outDir: `./out/${mode}/`,
  plugins: [
    css({
      filename: "tokens.css",
      baseSelector: ":root, :host",
      transform(token, options) {
        if (token.aliasOf) return;
        if (token.$type === "dimension") {
          const { value, unit } = rem(token.$value);
          return `${value}${unit}`;
        }
        if (token.$type === "shadow") {
          const layers = token.$value.map((l) => ({
            ...l,
            offsetX: rem(l.offsetX),
            offsetY: rem(l.offsetY),
            blur: rem(l.blur),
            spread: rem(l.spread),
          }));
          const copy = { ...token, $value: layers, mode: { ".": { ...token.mode["."], $value: layers } } };
          return transformCSSValue(copy, options);
        }
      },
      variableName: (token) => `--kx-${token.id.replaceAll(".", "-")}`,
    }),
  ],
});
```

Style Dictionary, per-mode files:

```js
import StyleDictionary from "style-dictionary";

const toRem = (d) => ({ value: d.value / 16, unit: "rem" });
const text = (d) => `${d.value}${d.unit}`;

StyleDictionary.registerTransform({
  name: "kx/dimension-rem",
  type: "value",
  filter: (token) => token.$type === "dimension" && typeof token.original.$value === "object",
  transform: (token) => text(toRem(token.$value)),
});
StyleDictionary.registerTransform({
  name: "kx/shadow-rem",
  type: "value",
  transitive: true,
  filter: (token) => token.$type === "shadow",
  transform: (token) =>
    token.$value
      .map((l) =>
        [l.offsetX, l.offsetY, l.blur, l.spread].map((d) => text(toRem(d))).concat(l.color).join(" "),
      )
      .join(", "),
});

const transforms = StyleDictionary.hooks.transformGroups.css
  .filter((name) => name !== "size/rem" && name !== "shadow/css/shorthand")
  .concat("kx/dimension-rem", "kx/shadow-rem");

const file = (name) => `../tokens/${name}.tokens.json`;

for (const mode of ["light", "dark"]) {
  const sd = new StyleDictionary({
    log: { verbosity: process.env.VERBOSE ? "verbose" : "default" },
    source: ["primitive.color", "primitive.scale", "semantic.base", `semantic.${mode}`].map(file),
    platforms: {
      css: {
        transforms,
        prefix: "kx",
        buildPath: `./out/${mode}/`,
        files: [
          {
            destination: "tokens.css",
            format: "css/variables",
            options: { selector: ":root, :host", outputReferences: true },
          },
        ],
      },
    },
  });
  await sd.buildAllPlatforms();
}
```

The resolver file:

```json
{
  "version": "2025.10",
  "sets": {
    "base": {
      "sources": [
        { "$ref": "tokens/primitive.color.tokens.json" },
        { "$ref": "tokens/primitive.scale.tokens.json" },
        { "$ref": "tokens/semantic.base.tokens.json" }
      ]
    }
  },
  "modifiers": {
    "mode": {
      "contexts": {
        "light": [{ "$ref": "tokens/semantic.light.tokens.json" }],
        "dark": [{ "$ref": "tokens/semantic.dark.tokens.json" }]
      },
      "default": "light"
    }
  },
  "resolutionOrder": [{ "$ref": "#/sets/base" }, { "$ref": "#/modifiers/mode" }]
}
```

Terrazzo with the resolver file:

```js
import { defineConfig } from "@terrazzo/cli";
import css from "@terrazzo/plugin-css";
import { transformCSSValue } from "@terrazzo/token-tools/css";

const mode = process.env.MODE;
const rem = (d) => ({ value: d.value / 16, unit: "rem" });
const file = (name) => `../tokens/${name}.tokens.json`;

export default defineConfig({
  tokens: ["../kx.resolver.json"],
  outDir: "./out/resolver/",
  plugins: [
    css({
      filename: "tokens.css",
      permutations: [
        { input: { mode: "light" }, prepare: (css) => `:root, :host {\n  color-scheme: light;\n  ${css}\n}` },
        {
          input: { mode: "dark" },
          prepare: (css) => `:root[data-theme="dark"], :host([data-theme="dark"]) {\n  color-scheme: dark;\n  ${css}\n}`,
        },
      ],
      transform(token, options) {
        if (token.aliasOf) return;
        if (token.$type === "dimension") {
          const { value, unit } = rem(token.$value);
          return `${value}${unit}`;
        }
        if (token.$type === "shadow") {
          const layers = token.$value.map((l) => ({
            ...l,
            offsetX: rem(l.offsetX),
            offsetY: rem(l.offsetY),
            blur: rem(l.blur),
            spread: rem(l.spread),
          }));
          const copy = { ...token, $value: layers, mode: { ".": { ...token.mode["."], $value: layers } } };
          return transformCSSValue(copy, options);
        }
      },
      variableName: (token) => `--kx-${token.id.replaceAll(".", "-")}`,
    }),
  ],
});
```

The folder layout for these was `tz/`, `sd/`, `tokens/` and `kx.resolver.json` side by side.
