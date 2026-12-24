import { defineConfig } from "@terrazzo/cli";
import { kxCss } from "./build/css.js";

const block = (mode, selector) => ({
  input: { mode },
  prepare: (css) => `${selector} {\n  color-scheme: ${mode};\n  ${css}\n}`,
});

export default defineConfig({
  tokens: ["./tokens/kx.resolver.json"],
  outDir: "./dist/",
  plugins: [
    kxCss({
      // Dark comes second and is more specific. A shadow root does not match :root, hence :host.
      permutations: [
        block("light", ":root, :host"),
        block("dark", ':root[data-kx-theme="dark"], :host([data-kx-theme="dark"])'),
      ],
    }),
  ],
});
