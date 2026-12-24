import css from "@terrazzo/plugin-css";
import { transformCSSValue } from "@terrazzo/token-tools/css";

// Token files are written in px. CSS gets rem, so text and spacing follow the reader's font size.
const rem = (d) => (d.unit === "rem" ? d : { value: d.value / 16, unit: "rem" });

function transform(token, options) {
  // Aliases stay as var() references.
  if (token.aliasOf) return;
  if (token.$type === "dimension") {
    const { value, unit } = rem(token.$value);
    return `${value}${unit}`;
  }
  if (token.$type === "shadow") {
    const layers = token.$value.map((layer) => ({
      ...layer,
      offsetX: rem(layer.offsetX),
      offsetY: rem(layer.offsetY),
      blur: rem(layer.blur),
      spread: rem(layer.spread),
    }));
    const mode = { ...token.mode, ".": { ...token.mode["."], $value: layers } };
    return transformCSSValue({ ...token, $value: layers, mode }, options);
  }
}

/** The CSS plugin as this package uses it. The caller says which selectors to write. */
export const kxCss = (options) =>
  css({
    filename: "tokens.css",
    transform,
    variableName: (token) => `--kx-${token.id.replaceAll(".", "-")}`,
    ...options,
  });
