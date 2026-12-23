import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Source } from "./check";

/** Paths of keys written twice in one object. Expects text that already parsed as JSON. */
function duplicateKeys(text: string): string[] {
  const found: string[] = [];
  // One entry per open object or array. Arrays have no keys of their own.
  const open: { path: string; keys: Set<string> }[] = [];
  let path = "";
  for (const [, string, colon, bracket] of text.matchAll(/("(?:[^"\\]|\\.)*")(\s*:)?|([{}[\]])/g)) {
    const parent = open.at(-1);
    if (bracket === "{" || bracket === "[") {
      open.push({ path, keys: new Set() });
    } else if (bracket) {
      open.pop();
      path = open.at(-1)?.path ?? "";
    } else if (colon && parent) {
      const key = JSON.parse(string) as string;
      path = parent.path ? `${parent.path}.${key}` : key;
      if (parent.keys.has(key)) found.push(path);
      parent.keys.add(key);
    }
  }
  return found;
}

/** Reads every *.tokens.json file in a folder. The contrast manifest is not a token file. */
export function loadSources(dir: string): Source[] {
  return readdirSync(dir)
    .filter((file) => file.endsWith(".tokens.json"))
    .sort()
    .map((file) => {
      const text = readFileSync(join(dir, file), "utf8");
      try {
        const data = JSON.parse(text) as unknown;
        return { file, data, duplicates: duplicateKeys(text) };
      } catch (cause) {
        throw new Error(`${file} is not valid JSON`, { cause });
      }
    });
}
