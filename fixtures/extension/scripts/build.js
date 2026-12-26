import { copyFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

await rm(at("dist"), { recursive: true, force: true });
await build({
  entryPoints: [at("src/content.ts"), at("src/plain.ts")],
  outdir: at("dist"),
  bundle: true,
  format: "iife",
  // Stylesheets arrive as strings, to be injected into the shadow root.
  loader: { ".css": "text" },
  logLevel: "warning",
});
await copyFile(at("manifest.json"), at("dist/manifest.json"));
