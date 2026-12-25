import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Source } from "../src/check";
import { checkContrast, type Manifest, type Pair } from "../src/contrast";
import { loadSources } from "../src/load";

const pkg = resolve(import.meta.dirname, "..");

const colour = (v: number, extra: object = {}) => ({
  $type: "color",
  $value: { colorSpace: "srgb", components: [v, v, v], ...extra },
});
const alias = (path: string) => ({ $value: `{${path}}` });

const fixture: Source[] = [
  {
    file: "primitive.color.tokens.json",
    data: {
      black: colour(0),
      white: colour(1),
      grey: colour(0.466667),
      none: { $type: "color", $value: { colorSpace: "srgb", components: ["none", 0, 0] } },
      faded: colour(0, { alpha: 0.5 }),
      wide: colour(0, { colorSpace: "display-p3" }),
      loop: alias("back"),
      back: alias("loop"),
    },
  },
  { file: "semantic.light.tokens.json", data: { ink: alias("black") } },
  { file: "semantic.dark.tokens.json", data: { ink: alias("white") } },
];

const pair = (
  foreground: string,
  background: string,
  minRatio: number | undefined = 4.5,
): Pair => ({
  id: `${foreground}__on__${background}`,
  foreground,
  background,
  minRatio,
});

const one = (required: Pair) =>
  checkContrast(fixture, { pairs: [required], informational: [] }).light.required[0];

describe("checkContrast", () => {
  it("gives 21 for black and white, whichever is in front", () => {
    for (const result of [one(pair("black", "white")), one(pair("white", "black"))]) {
      expect(result.ratio).toBeCloseTo(21, 10);
      expect(result.passes).toBe(true);
    }
  });

  it("fails a pair below its minimum", () => {
    const result = one(pair("grey", "white"));
    expect(result.ratio?.toFixed(2)).toBe("4.48");
    expect(result.passes).toBe(false);
    expect(result.error).toBeUndefined();
  });

  it("reads a none component as zero", () => {
    expect(one(pair("none", "white")).ratio).toBeCloseTo(21, 10);
  });

  it("follows each mode's own file", () => {
    const { light, dark } = checkContrast(fixture, {
      pairs: [pair("ink", "white")],
      informational: [],
    });
    expect(light.required[0].ratio).toBeCloseTo(21, 10);
    expect(dark.required[0].ratio).toBeCloseTo(1, 10);
  });

  it.each([
    ["missing", "is missing"],
    ["loop", "aliases loop"],
    ["faded", "is transparent"],
    ["wide", "is not an sRGB colour"],
  ])("reports an error for %s", (path, message) => {
    for (const required of [pair(path, "white"), pair("white", path)]) {
      const result = one(required);
      expect(result.passes).toBe(false);
      expect(result.error).toContain(path);
      expect(result.error).toContain(message);
    }
  });

  it("fails a required pair without a numeric minRatio", () => {
    for (const minRatio of [null, "4.5"]) {
      const result = one({ ...pair("black", "white"), minRatio: minRatio as unknown as number });
      expect(result.passes).toBe(false);
      expect(result.error).toContain("minRatio");
    }
  });
});

describe("the token colours", () => {
  const manifest = JSON.parse(
    readFileSync(join(pkg, "tokens", "contrast-pairs.json"), "utf8"),
  ) as Manifest;
  const results = checkContrast(loadSources(join(pkg, "tokens")), manifest);

  it.each(["light", "dark"] as const)("meet every required ratio in %s", (mode) => {
    const { required, informational } = results[mode];
    expect(required).toHaveLength(50);
    expect(informational).toHaveLength(4);
    expect([...required, ...informational].filter((r) => r.error)).toEqual([]);
    expect(required.filter((r) => !r.passes)).toEqual([]);
  });
});
