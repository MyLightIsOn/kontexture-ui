import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { check } from "../src/check";
import { loadSources } from "../src/load";

/** Loads one token file holding `text` and returns the duplicate-path findings. */
function duplicates(text: string): string[] {
  const dir = mkdtempSync(join(tmpdir(), "kx-tokens-"));
  try {
    writeFileSync(join(dir, "a.tokens.json"), text);
    return check(loadSources(dir))
      .findings.filter((f) => f.code === "duplicate-path")
      .map((f) => f.path);
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const token = '{ "$type": "number", "$value": 1 }';

describe("loadSources", () => {
  it("reports a path written twice in one file", () => {
    expect(duplicates(`{ "g": { "a": ${token}, "a": ${token} } }`)).toEqual(["g.a"]);
  });

  it("sees through escapes, and reports a repeated key inside a value", () => {
    expect(duplicates('{ "a": 1, "\\u0061": 2 }')).toEqual(["a"]);
    expect(duplicates('{ "a": { "$value": { "unit": "px", "unit": "rem" } } }')).toEqual([
      "a.$value.unit",
    ]);
  });

  it("does not mistake repeated text for a repeated key", () => {
    const text = '{ "a": { "$description": "a\\": {", "b": ["x", "x", { "a": 1 }, { "a": 1 }] } }';
    expect(duplicates(text)).toEqual([]);
  });
});
