import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Source } from "./check";

/** Reads every *.tokens.json file in a folder. The contrast manifest is not a token file. */
export function loadSources(dir: string): Source[] {
  return readdirSync(dir)
    .filter((file) => file.endsWith(".tokens.json"))
    .sort()
    .map((file) => {
      const text = readFileSync(join(dir, file), "utf8");
      try {
        return { file, data: JSON.parse(text) as unknown };
      } catch (cause) {
        throw new Error(`${file} is not valid JSON`, { cause });
      }
    });
}
