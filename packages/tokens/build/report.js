// Writes reports/validation-report.md. It reports failures; `pnpm test` is what stops them.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check } from "../src/check.ts";
import { checkContrast, renderReport } from "../src/contrast.ts";
import { loadSources } from "../src/load.ts";

const root = join(import.meta.dirname, "..");
// The test passes its own folder and file, so running it leaves the committed report alone.
const [tokens = join(root, "tokens"), out = join(root, "reports", "validation-report.md")] =
  process.argv.slice(2);
const manifest = JSON.parse(readFileSync(join(tokens, "contrast-pairs.json"), "utf8"));
const sources = loadSources(tokens);

writeFileSync(
  out,
  renderReport(checkContrast(sources, manifest), check(sources).findings.length === 0),
);
