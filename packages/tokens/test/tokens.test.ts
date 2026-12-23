import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { check } from "../src/check";
import { loadSources } from "../src/load";

const sources = loadSources(join(import.meta.dirname, "..", "tokens"));

describe("the token files", () => {
  it("are all loaded, without the contrast manifest", () => {
    expect(sources.map((source) => source.file)).toEqual([
      "primitive.color.tokens.json",
      "primitive.scale.tokens.json",
      "semantic.base.tokens.json",
      "semantic.dark.tokens.json",
      "semantic.light.tokens.json",
    ]);
  });

  it("pass every check", () => {
    const { findings, names } = check(sources);
    expect(findings).toEqual([]);
    expect(names.light).toContain("--kx-color-action-primary-background-hover");
    expect(names.dark).toEqual(names.light);
  });
});
