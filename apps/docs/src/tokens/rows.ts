/** The token files as rows for the docs pages. No Storybook or Lit, so another site can use it. */
import type { Source } from "../../../../packages/tokens/src/check";

export interface Value {
  /** The path this token points at, if it is an alias. */
  alias?: string;
  /** The value at the end of the aliases. */
  text: string;
}

export interface Row extends Value {
  path: string;
  cssVar: string;
}

export interface ModeRow {
  path: string;
  cssVar: string;
  light: Value;
  dark: Value;
}

export interface Group<T = Row> {
  name: string;
  rows: T[];
}

type Mode = "light" | "dark";

interface Token {
  type: string;
  value: unknown;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const aliasTarget = (value: unknown) =>
  typeof value === "string" ? /^\{(.+)\}$/.exec(value)?.[1] : undefined;
const cssName = (path: string) => `--kx-${path.replaceAll(".", "-")}`;

/** Every token in one mode, by path, in file order. A group's type applies to what is in it. */
function tokensOf(sources: Source[], mode: Mode): Map<string, Token> {
  const other = `semantic.${mode === "light" ? "dark" : "light"}.tokens.json`;
  const found = new Map<string, Token>();
  const visit = (node: unknown, path: string, inherited: string) => {
    if (!isObject(node)) return;
    const type = (node.$type as string | undefined) ?? inherited;
    if ("$value" in node) found.set(path, { type, value: node.$value });
    for (const [key, child] of Object.entries(node)) {
      if (!key.startsWith("$")) visit(child, path ? `${path}.${key}` : key, type);
    }
  };
  for (const source of sources) if (source.file !== other) visit(source.data, "", "");
  return found;
}

function resolve(tokens: Map<string, Token>, value: unknown): unknown {
  const target = aliasTarget(value);
  return target === undefined ? value : resolve(tokens, tokens.get(target)?.value);
}

type Measure = { value: number; unit: string };
const measure = ({ value, unit }: Measure) => `${value}${unit}`;

function format(tokens: Map<string, Token>, type: string, raw: unknown): string {
  const value = resolve(tokens, raw);
  switch (type) {
    case "color": {
      const { hex, alpha = 1 } = value as { hex: string; alpha?: number };
      return alpha < 1 ? `${hex} at ${Math.round(alpha * 100)}%` : hex;
    }
    case "dimension":
    case "duration":
      return measure(value as Measure);
    case "cubicBezier":
      return `cubic-bezier(${(value as number[]).join(", ")})`;
    case "fontFamily":
      return [value as string | string[]].flat().join(", ");
    case "shadow":
      return [value as Record<string, unknown>]
        .flat()
        .map((layer) => {
          const lengths = ["offsetX", "offsetY", "blur", "spread"].map((field) =>
            measure(resolve(tokens, layer[field]) as Measure),
          );
          return [...lengths, format(tokens, "color", layer.color)].join(" ");
        })
        .join(", ");
    default:
      // A composite this does not know would print as [object Object].
      if (isObject(value)) throw new Error(`Cannot write a "${type}" value`);
      return String(value);
  }
}

function valueOf(tokens: Map<string, Token>, path: string): Value {
  const token = tokens.get(path)!;
  const alias = aliasTarget(token.value);
  const text = format(tokens, token.type, token.value);
  return alias ? { alias, text } : { text };
}

const row = (tokens: Map<string, Token>, path: string): Row => ({
  path,
  cssVar: cssName(path),
  ...valueOf(tokens, path),
});

function modeRows(sources: Source[], prefix: string): ModeRow[] {
  const light = tokensOf(sources, "light");
  const dark = tokensOf(sources, "dark");
  const paths = new Set([...light.keys(), ...dark.keys()]);
  return [...paths]
    .filter((path) => path.startsWith(prefix))
    .map((path) => {
      for (const [mode, tokens] of Object.entries({ light, dark })) {
        if (!tokens.has(path)) throw new Error(`${path} is missing in ${mode} mode`);
      }
      return {
        path,
        cssVar: cssName(path),
        light: valueOf(light, path),
        dark: valueOf(dark, path),
      };
    });
}

/** Groups in the order their first row appears. */
function groupBy<T extends { path: string }>(rows: T[], name: (path: string) => string) {
  const groups = new Map<string, T[]>();
  for (const item of rows) {
    const key = name(item.path);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups].map(([key, grouped]): Group<T> => ({ name: key, rows: grouped }));
}

/** The light file's rows for paths that do not change by mode. */
function plainRows(sources: Source[], prefixes: string[]): Row[] {
  const tokens = tokensOf(sources, "light");
  return prefixes.flatMap((prefix) =>
    [...tokens.keys()].filter((path) => path.startsWith(prefix)).map((path) => row(tokens, path)),
  );
}

export const semanticColors = (sources: Source[]) =>
  groupBy(modeRows(sources, "color."), (path) => path.split(".")[1]);

/** A ramp has steps under its name. Single colors, such as white, go together. */
export const primitiveRamps = (sources: Source[]) =>
  groupBy(plainRows(sources, ["primitive.color."]), (path) => {
    const parts = path.split(".");
    return parts.length > 3 ? parts[2] : "base";
  });

export const typography = (sources: Source[]) => ({
  roles: groupBy(plainRows(sources, ["typography."]), (path) => path.split(".")[1]),
  fonts: groupBy(plainRows(sources, ["primitive.font."]), (path) => path.split(".")[2]),
});

const scaleGroups: [string, string[]][] = [
  ["Spacing", ["space.", "primitive.space."]],
  ["Size", ["size.", "primitive.size."]],
  ["Radius", ["radius.", "primitive.radius."]],
  ["Border", ["border.", "focus.", "primitive.border-width."]],
  ["Motion", ["motion.", "primitive.duration.", "primitive.easing."]],
];

export const scales = (sources: Source[]) => ({
  groups: scaleGroups.map(([name, prefixes]): Group => ({
    name,
    rows: plainRows(sources, prefixes),
  })),
  elevation: modeRows(sources, "shadow."),
});

/** A name, a CSS variable, or a line of code with a `--kx-…` variable somewhere in it. */
export function matches(item: { path: string; cssVar: string }, query: string): boolean {
  const typed = query.trim().toLowerCase();
  const wanted = /--kx-[a-z0-9-]+/.exec(typed)?.[0] ?? typed;
  return item.path.includes(wanted) || item.cssVar.includes(wanted);
}
