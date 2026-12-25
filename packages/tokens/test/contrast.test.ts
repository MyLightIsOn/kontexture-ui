import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { check, type Source } from "../src/check";
import {
  checkContrast,
  renderReport,
  type Manifest,
  type ModeResult,
  type Pair,
  type PairResult,
} from "../src/contrast";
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

  it("fails a required pair whose minRatio every colour would meet", () => {
    for (const minRatio of [0, 0.45, 1, -4.5]) {
      const result = one(pair("white", "white", minRatio));
      expect(result.passes).toBe(false);
      expect(result.error).toContain("minRatio");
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
  const sources = loadSources(join(pkg, "tokens"));
  const results = checkContrast(sources, manifest);

  it("are reported in the committed report", () => {
    const report = renderReport(results, check(sources).findings.length === 0);
    expect(report).toContain("Contrast pairs: 50 checked per mode, 0 failing.");
    expect(
      readFileSync(join(pkg, "reports", "validation-report.md"), "utf8"),
      "Run pnpm report and commit the result",
    ).toBe(report);
  });

  it.each(["light", "dark"] as const)("meet every required ratio in %s", (mode) => {
    const { required, informational } = results[mode];
    expect(required).toHaveLength(50);
    expect(informational).toHaveLength(4);
    expect([...required, ...informational].filter((r) => r.error)).toEqual([]);
    expect(required.filter((r) => !r.passes)).toEqual([]);
  });
});

describe("renderReport", () => {
  const row = (result: Partial<PairResult>): PairResult => ({
    ...pair("ink", "paper"),
    wcag: "1.4.3",
    passes: true,
    ...result,
  });
  const render = (required: PairResult[], informational: PairResult[] = []) => {
    const mode: ModeResult = { required, informational };
    return renderReport({ light: mode, dark: mode }, true);
  };

  it("never prints a failing ratio as if it reached the minimum", () => {
    expect(render([row({ ratio: 4.496, passes: false })])).toContain(
      "| ink | paper | 4.5 (WCAG 1.4.3) | 4.49 | FAIL |",
    );
  });

  it("gives informational pairs no result", () => {
    expect(render([], [row({ minRatio: undefined, ratio: 1.2 })])).toContain(
      "| ink | paper | informational | 1.20 |  |",
    );
  });

  it("shows an error in place of the ratio, and counts it as failing", () => {
    const report = render([row({ error: "ink: ink is missing", passes: false })]);
    expect(report).toContain("| ink: ink is missing | FAIL |");
    expect(report).toContain("Contrast pairs: 1 checked per mode, 2 failing.");
  });

  it("says when the structural checks fail", () => {
    const mode: ModeResult = { required: [], informational: [] };
    expect(renderReport({ light: mode, dark: mode }, false)).toContain("Structural checks: FAIL");
  });
});
