import { describe, expect, it } from "vitest";
import { check, type Source } from "../src/check";

const px = (value: number) => ({ value, unit: "px" });
const red = { colorSpace: "srgb", components: [1, 0, 0], hex: "#ff0000" };

/** A small valid set. Each test breaks one thing in it. */
function valid() {
  return {
    "primitive.tokens.json": {
      primitive: {
        red: { $type: "color", $value: red },
        space: { $type: "dimension", $value: px(4) },
      },
    },
    "semantic.base.tokens.json": {
      space: { gap: { $value: "{primitive.space}" } },
    },
    "semantic.light.tokens.json": {
      color: { $type: "color", text: { $value: "{primitive.red}" } },
    },
    "semantic.dark.tokens.json": {
      color: { $type: "color", text: { $value: "{primitive.red}" } },
    },
  } as Record<string, Record<string, unknown>>;
}

const sources = (files: Record<string, unknown>): Source[] =>
  Object.entries(files).map(([file, data]) => ({ file, data }));

/** Adds a top-level entry to one file and returns the findings as "code path". */
function broken(file: string, extra: Record<string, unknown>): string[] {
  const files = valid();
  files[file] = { ...files[file], ...extra };
  return check(sources(files)).findings.map((f) => `${f.code} ${f.path}`);
}

const base = "semantic.base.tokens.json";

describe("check", () => {
  it("accepts a valid set and lists the CSS names of each mode", () => {
    const result = check(sources(valid()));
    expect(result.findings).toEqual([]);
    expect(result.names.light).toEqual([
      "--kx-color-text",
      "--kx-primitive-red",
      "--kx-primitive-space",
      "--kx-space-gap",
    ]);
    expect(result.names.dark).toEqual(result.names.light);
  });

  it("reports a missing alias target", () => {
    expect(broken(base, { a: { $value: "{primitive.nope}" } })).toEqual(["missing-target a"]);
  });

  it("reports an alias cycle once, not the tokens that lead into it", () => {
    const found = broken(base, {
      c: { $value: "{b}" },
      b: { $value: "{a}" },
      a: { $value: "{b}" },
    });
    expect(found).toEqual(["cycle a"]);
  });

  it("reports a token that aliases itself", () => {
    expect(broken(base, { a: { $value: "{a}" } })).toEqual(["cycle a"]);
  });

  it("reports an alias to a different type, also through a chain", () => {
    const found = broken(base, {
      a: { $type: "color", $value: "{b}" },
      b: { $value: "{primitive.space}" },
    });
    expect(found).toEqual(["type-mismatch a"]);
  });

  it("reports a shadow colour that aliases a dimension", () => {
    const layer = {
      color: "{primitive.space}",
      offsetX: px(0),
      offsetY: px(1),
      blur: px(2),
      spread: px(0),
    };
    expect(broken(base, { s: { $type: "shadow", $value: [layer] } })).toEqual(["type-mismatch s"]);
  });

  it.each([
    ["dimension", "4px"],
    ["dimension", { value: 4, unit: "em" }],
    ["duration", { value: "100", unit: "ms" }],
    ["color", "#ff0000"],
    ["color", { colorSpace: "srgb", components: [1, 0] }],
    ["fontWeight", 0],
    ["fontFamily", []],
    ["cubicBezier", [2, 0, 1, 1]],
    ["shadow", { color: red }],
  ])("reports a %s written as %j", ($type, $value) => {
    expect(broken(base, { a: { $type, $value } })).toEqual(["bad-value a"]);
  });

  it("reports two paths that become one CSS name", () => {
    const found = broken(base, {
      a: { "b-c": { $value: "{primitive.space}" } },
      "a-b": { c: { $value: "{primitive.space}" } },
    });
    expect(found).toEqual(["css-collision a-b.c"]);
  });

  it("reports a path defined by two files that load together", () => {
    const found = broken(base, { primitive: { space: { $type: "dimension", $value: px(8) } } });
    expect(found).toEqual(["duplicate-path primitive.space"]);
  });

  it("reports a token in one file that is a group in another", () => {
    const found = broken(base, { primitive: { red: { dark: { $value: "{primitive.space}" } } } });
    expect(found).toEqual(["duplicate-path primitive.red"]);
  });

  it("reports paths that only one mode defines", () => {
    const found = broken("semantic.dark.tokens.json", { extra: { $value: "{primitive.red}" } });
    expect(found).toEqual(["mode-mismatch extra"]);
  });

  it("reports a path whose type differs between modes", () => {
    const files = valid();
    files["semantic.dark.tokens.json"] = { color: { text: { $value: "{primitive.space}" } } };
    expect(check(sources(files)).findings.map((f) => f.code)).toEqual(["mode-mismatch"]);
  });

  it.each([
    ["a $ref token", { a: { $ref: "#/primitive/red" } }, "unknown-input a"],
    ["$extends on a group", { g: { $extends: "{primitive}" } }, "unknown-input g"],
    ["an unknown type", { a: { $type: "gradient", $value: [] } }, "unknown-input a"],
    ["a token with no type", { a: { $value: 3 } }, "unknown-input a"],
    ["a stray value in a group", { g: { a: "{primitive.red}" } }, "unknown-input g.a"],
    ["a dot in a name", { "a.b": { $value: "{primitive.red}" } }, "unknown-input a.b"],
    ["a child inside a token", { a: { $value: "{primitive.red}", b: {} } }, "unknown-input a"],
  ])("reports %s", (_label, extra, expected) => {
    expect(broken(base, extra)).toEqual([expected]);
  });

  it("reports a file that is not an object", () => {
    const found = check([...sources(valid()), { file: "x.tokens.json", data: [] }]).findings;
    expect(found.map((f) => f.code)).toEqual(["unknown-input"]);
  });

  it("reports a missing mode file", () => {
    const files = valid();
    delete files["semantic.dark.tokens.json"];
    const found = check(sources(files)).findings;
    expect(found.map((f) => `${f.code} ${f.path}`)).toContain(
      "unknown-input semantic.dark.tokens.json",
    );
  });

  it("gives identical output whatever the order of files and keys", () => {
    const reverse = (value: unknown): unknown =>
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(
            Object.entries(value)
              .reverse()
              .map(([k, v]) => [k, reverse(v)]),
          )
        : value;
    const files = valid();
    files[base] = {
      ...files[base],
      z: { $value: "{y}" },
      y: { $value: "{z}" },
      m: { $value: "{gone}" },
      n: { $type: "dimension", $value: { value: 4, unit: "em" } },
      u: { $ref: "#/a" },
      t: { $type: "nope", $value: 1 },
      primitive: { space: { $type: "dimension", $value: px(8) } },
      a: { "b-c": { $value: "{primitive.space}" } },
      "a-b": { c: { $value: "{primitive.space}" } },
    };
    const forwards = check(sources(files));
    const backwards = check(
      sources(files)
        .reverse()
        .map(({ file, data }) => ({ file, data: reverse(data) })),
    );
    expect(forwards.findings.length).toBeGreaterThan(3);
    expect(JSON.stringify(backwards)).toBe(JSON.stringify(forwards));
  });
});

describe("check, edge cases", () => {
  it.each([
    ["an unknown colour space", { ...red, colorSpace: "sRGB" }],
    ["sRGB components out of range", { colorSpace: "srgb", components: [255, 0, 0] }],
    ["a hex that disagrees with the components", { ...red, hex: "#00ff00" }],
  ])("reports %s", (_label, $value) => {
    expect(broken(base, { a: { $type: "color", $value } })).toEqual(["bad-value a"]);
  });

  it("accepts a hex that is the rounded components", () => {
    const $value = { colorSpace: "srgb", components: [0.5, "none", 1], hex: "#8000FF" };
    expect(broken(base, { a: { $type: "color", $value } })).toEqual([]);
  });

  it.each(["toString", "constructor", "__proto__"])("reports %s as an unknown type", ($type) => {
    expect(broken(base, { a: { $type, $value: 1 } })).toEqual(["unknown-input a"]);
  });

  it.each(["a b", "Foo", "fooBar", "a_b", "-a", "a-", "a--b", ""])(
    "reports the name %j",
    (name) => {
      const found = broken(base, { g: { [name]: { $value: "{primitive.space}" } } });
      expect(found).toEqual([`unknown-input g.${name}`]);
    },
  );

  it("accepts lowercase names with digits and hyphens", () => {
    const found = broken(base, { "black-a40": { "2xl": { $value: "{primitive.space}" } } });
    expect(found).toEqual([]);
  });

  it("reports a $type that is not a string, even inside a typed group", () => {
    const found = broken(base, { g: { $type: "dimension", a: { $type: 5, $value: px(1) } } });
    expect(found).toEqual(["unknown-input g.a"]);
  });

  it("gives the same message whatever the order of keys inside a value", () => {
    const messages = [
      { value: 4, unit: "em" },
      { unit: "em", value: 4 },
    ].map((value) => {
      const files = valid();
      files[base] = { a: { $type: "dimension", $value: value } };
      return check(sources(files)).findings.map((f) => f.message);
    });
    expect(messages[0]).toEqual(messages[1]);
  });
});
