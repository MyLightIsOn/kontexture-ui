// Runs before `tz build`, which accepts some broken input and leaves it out of the CSS.
import { join } from "node:path";
import { check } from "../src/check.ts";
import { loadSources } from "../src/load.ts";

const dir = process.argv[2] ?? join(import.meta.dirname, "..", "tokens");
const { findings } = check(loadSources(dir));

for (const { code, path, message } of findings) console.error(`${code}: ${path} ${message}`);
if (findings.length > 0) process.exitCode = 1;
