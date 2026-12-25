/** WCAG contrast for the pairs in contrast-pairs.json, in each mode. */

// Types only: Node runs this file directly, and cannot resolve an extensionless import.
import type { Source } from "./check";

export interface Pair {
  id: string;
  foreground: string;
  background: string;
  /** Left out on informational pairs. */
  minRatio?: number;
  wcag?: string;
}

export interface Manifest {
  pairs: Pair[];
  informational: Pair[];
}

export interface PairResult extends Pair {
  ratio?: number;
  error?: string;
  passes: boolean;
}

export interface ModeResult {
  required: PairResult[];
  informational: PairResult[];
}

type Mode = "light" | "dark";

interface Color {
  colorSpace?: unknown;
  components?: unknown;
  alpha?: unknown;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Every token value in the files, by path. */
function values(sources: Source[]): Map<string, unknown> {
  const found = new Map<string, unknown>();
  const visit = (node: unknown, path: string) => {
    if (!isObject(node)) return;
    if ("$value" in node) found.set(path, node.$value);
    for (const [key, child] of Object.entries(node)) {
      if (!key.startsWith("$")) visit(child, path ? `${path}.${key}` : key);
    }
  };
  for (const source of sources) visit(source.data, "");
  return found;
}

/** Relative luminance of the colour a path leads to. Throws if a ratio would be meaningless. */
function luminance(tokens: Map<string, unknown>, path: string): number {
  const seen = new Set<string>();
  let current = path;
  let value = tokens.get(current);
  while (typeof value === "string") {
    if (seen.has(current)) throw new Error(`${path}: its aliases loop`);
    seen.add(current);
    current = value.slice(1, -1);
    value = tokens.get(current);
  }
  if (value === undefined) throw new Error(`${path}: ${current} is missing`);

  const { colorSpace, components, alpha = 1 } = value as Color;
  const channels = Array.isArray(components)
    ? components.map((component) => (component === "none" ? 0 : component))
    : [];
  const inRange = (c: unknown) => typeof c === "number" && c >= 0 && c <= 1;
  if (colorSpace !== "srgb" || channels.length !== 3 || !channels.every(inRange)) {
    throw new Error(`${path}: ${current} is not an sRGB colour`);
  }
  if (alpha !== 1) throw new Error(`${path}: ${current} is transparent`);

  const [r, g, b] = (channels as number[]).map((c) => {
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function measure(tokens: Map<string, unknown>, pair: Pair, required: boolean): PairResult {
  try {
    const [low, high] = [pair.foreground, pair.background]
      .map((path) => luminance(tokens, path))
      .sort((a, b) => a - b);
    const ratio = (high + 0.05) / (low + 0.05);
    if (!required) return { ...pair, ratio, passes: true };
    // Every ratio is at least 1, so a minimum that low (a typo for 4.5, say) would check nothing.
    if (typeof pair.minRatio !== "number" || !(pair.minRatio > 1)) {
      return {
        ...pair,
        ratio,
        error: `${pair.id}: minRatio is not a number above 1`,
        passes: false,
      };
    }
    return { ...pair, ratio, passes: ratio >= pair.minRatio };
  } catch (error) {
    return { ...pair, error: (error as Error).message, passes: false };
  }
}

export function checkContrast(
  sources: Source[],
  manifest: Manifest,
): { light: ModeResult; dark: ModeResult } {
  const load = (mode: Mode): ModeResult => {
    const other = `semantic.${mode === "light" ? "dark" : "light"}.tokens.json`;
    const tokens = values(sources.filter((source) => source.file !== other));
    return {
      required: manifest.pairs.map((pair) => measure(tokens, pair, true)),
      informational: manifest.informational.map((pair) => measure(tokens, pair, false)),
    };
  };
  return { light: load("light"), dark: load("dark") };
}

/** One table row. A failing ratio is rounded down, so it never reads as reaching the minimum. */
function reportRow(result: PairResult, required: boolean): string {
  const { foreground, background, minRatio, wcag, ratio, error, passes } = result;
  // One decimal for 3.0 and 4.5, and more only if the manifest writes more.
  const minimum = Number.isInteger(minRatio) ? minRatio!.toFixed(1) : (minRatio ?? "-");
  const needed = required ? `${minimum}${wcag ? ` (WCAG ${wcag})` : ""}` : "informational";
  const shown = passes ? ratio : Math.floor((ratio ?? 0) * 100) / 100;
  const actual = error ?? shown!.toFixed(2);
  // An informational pair can be broken, but it cannot fail.
  const verdict = passes ? (required ? "pass" : "") : required ? "FAIL" : "ERROR";
  return `| ${foreground} | ${background} | ${needed} | ${actual} | ${verdict} |`;
}

export function renderReport(
  results: { light: ModeResult; dark: ModeResult },
  structuralPass: boolean,
): string {
  const failing = [results.light, results.dark]
    .flatMap((mode) => mode.required)
    .filter((result) => !result.passes).length;
  const section = (title: string, { required, informational }: ModeResult) => [
    "",
    `## ${title} mode`,
    "",
    "| Foreground | Background | Required | Actual | Result |",
    "|---|---|---|---|---|",
    ...required.map((result) => reportRow(result, true)),
    ...informational.map((result) => reportRow(result, false)),
  ];
  return [
    "# Token validation report",
    "",
    `Structural checks: ${structuralPass ? "PASS" : "FAIL"}`,
    "",
    `Contrast pairs: ${results.light.required.length} checked per mode, ${failing} failing.`,
    ...section("Light", results.light),
    ...section("Dark", results.dark),
    "",
  ].join("\n");
}
