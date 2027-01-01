import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadSources } from "../../../packages/tokens/src/load";
import {
  matches,
  primitiveRamps,
  scales,
  semanticColors,
  typography,
  type Group,
  type ModeRow,
  type Row,
} from "../src/tokens/rows";

const sources = loadSources("packages/tokens/tokens");

const rowsOf = <T>(groups: Group<T>[]) => groups.flatMap((group) => group.rows);
const colors = semanticColors(sources);
const { roles, fonts } = typography(sources);
const { groups, elevation } = scales(sources);
const modeRows: ModeRow[] = [...rowsOf(colors), ...elevation];
const plainRows: Row[] = rowsOf([...primitiveRamps(sources), ...roles, ...fonts, ...groups]);
const allRows = [...modeRows, ...plainRows];

const color = (path: string) => modeRows.find((row) => row.path === path)!;
const plain = (path: string) => plainRows.find((row) => row.path === path)!;

/** Every path in the files that holds a value. */
function pathsInFiles(): Set<string> {
  const found = new Set<string>();
  const visit = (node: unknown, path: string) => {
    if (typeof node !== "object" || node === null || Array.isArray(node)) return;
    if ("$value" in node) found.add(path);
    for (const [key, child] of Object.entries(node)) {
      if (!key.startsWith("$")) visit(child, path ? `${path}.${key}` : key);
    }
  };
  for (const source of sources) visit(source.data, "");
  return found;
}

describe("token rows", () => {
  it("puts every token in the files on a page", () => {
    const shown = allRows.map((row) => row.path);
    expect([...shown].sort()).toEqual([...pathsInFiles()].sort());
  });

  it("names the variables the build writes", () => {
    const css = readFileSync("packages/tokens/dist/tokens.css", "utf8");
    for (const { cssVar } of allRows) expect(css).toContain(`${cssVar}:`);
  });

  it("gives a semantic color its alias and value in each mode", () => {
    const row = color("color.surface.canvas");
    expect(row.cssVar).toBe("--kx-color-surface-canvas");
    expect(row.light).toEqual({ alias: "primitive.color.sand.100", text: "#F4F0E8" });
    expect(row.dark.alias).toMatch(/^primitive\.color\./);
    expect(row.dark.text).not.toBe(row.light.text);
  });

  it("writes each kind of value", () => {
    expect(plain("space.control.gap").text).toBe("8px");
    expect(plain("motion.feedback.duration").text).toBe("100ms");
    expect(plain("motion.easing.enter").text).toBe("cubic-bezier(0.2, 0, 0, 1)");
    expect(plain("typography.body.font-family").text).toBe("Inter, system-ui, sans-serif");
    expect(plain("typography.body.font-weight").text).toBe("400");
    expect(color("color.surface.scrim").light.text).toBe("#000000 at 40%");
    expect(color("shadow.floating").light.text).toMatch(/^0px 8px 24px 0px #000000 at 12%, /);
  });

  it("groups the pages the way they read", () => {
    expect(colors.map((group) => group.name)).toContain("surface");
    expect(primitiveRamps(sources).map((group) => group.name)).toContain("base");
    expect(roles.map((group) => group.name)).toContain("body");
    expect(groups.map((group) => group.name)).toEqual([
      "Spacing",
      "Size",
      "Radius",
      "Border",
      "Motion",
    ]);
  });

  const colorFile = (mode: string, data: object) => ({
    file: `semantic.${mode}.tokens.json`,
    data: { color: { $type: "color", ...data } },
  });
  const white = { $value: { hex: "#FFFFFF" } };

  it("names the mode a color is missing from", () => {
    const both = { a: { b: white } };
    for (const [has, lacks] of [
      ["light", "dark"],
      ["dark", "light"],
    ]) {
      const files = [colorFile(has, both), colorFile(lacks, {})];
      expect(() => semanticColors(files)).toThrow(`color.a.b is missing in ${lacks} mode`);
    }
  });

  it("refuses a kind of value it cannot write", () => {
    const border = { $type: "border", $value: { width: "1px" } };
    const file = { file: "semantic.base.tokens.json", data: { space: { edge: border } } };
    expect(() => scales([file])).toThrow('Cannot write a "border" value');
  });

  it("matches a name, a variable or a var() pasted whole", () => {
    const row = { path: "color.text.primary", cssVar: "--kx-color-text-primary" };
    const queries = [
      "",
      "text.prim",
      "TEXT-PRIMARY",
      "--kx-color-text-primary",
      " var(--kx-color-text-primary); ",
      "--kx-color-text-primary:",
      "var(--kx-color-text-primary, #000)",
      "color: var(--kx-color-text-primary);",
      "`--kx-color-text-primary`",
      "'--KX-color-text-primary'",
    ];
    for (const query of queries) expect(matches(row, query), query).toBe(true);
    expect(matches(row, "surface")).toBe(false);
  });
});
