import js from "@eslint/js";
import prettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["**/dist/**", "**/storybook-static/**", "**/coverage/**"]),
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ["**/*.{js,mjs}"], languageOptions: { globals: globals.node } },
  // One-off scripts may ignore a failure on purpose.
  { files: ["scripts/**"], rules: { "no-empty": ["error", { allowEmptyCatch: true }] } },
  prettier,
);
