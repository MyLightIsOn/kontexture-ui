// Writes reports/validation-report.md. It reports failures; `pnpm test` is what stops them.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check } from "../src/check.ts";
import { checkContrast, renderReport } from "../src/contrast.ts";
import { loadSources } from "../src/load.ts";

const root = join(import.meta.dirname, "..");
const manifest = JSON.parse(readFileSync(join(root, "tokens", "contrast-pairs.json"), "utf8"));
const sources = loadSources(join(root, "tokens"));

writeFileSync(
  join(root, "reports", "validation-report.md"),
  renderReport(checkContrast(sources, manifest), check(sources).findings.length === 0),
);
