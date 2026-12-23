/** Structural checks for DTCG token files. Contrast is checked separately (#7). */

export interface Source {
  file: string;
  data: unknown;
  /** Paths written twice in the file. Parsed JSON keeps only the last, so the loader finds them. */
  duplicates?: string[];
}

export type Code =
  | "missing-target"
  | "cycle"
  | "type-mismatch"
  | "bad-value"
  | "css-collision"
  | "mode-mismatch"
  | "duplicate-path"
  | "unknown-input";

export interface Finding {
  code: Code;
  path: string;
  message: string;
}

export interface Result {
  findings: Finding[];
  names: { light: string[]; dark: string[] };
}

type Mode = "light" | "dark";
type Report = (code: Code, path: string, message: string) => void;

interface Token {
  path: string;
  file: string;
  type: string | undefined;
  value: unknown;
}

/** A place where a value points at another token. `expected` is set inside composite values. */
interface Ref {
  target: string;
  expected?: string;
}

const modeFile = (mode: Mode) => `semantic.${mode}.tokens.json`;
const namePattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const groupKeys = new Set(["$type", "$description", "$deprecated", "$extensions"]);
const tokenKeys = new Set([...groupKeys, "$value"]);
const shadowFields: Record<string, string> = {
  color: "color",
  offsetX: "dimension",
  offsetY: "dimension",
  blur: "dimension",
  spread: "dimension",
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isNumber = (value: unknown): value is number => Number.isFinite(value);
const hasOnly = (value: Record<string, unknown>, keys: string[]) =>
  Object.keys(value).every((key) => keys.includes(key));
const aliasTarget = (value: unknown) =>
  typeof value === "string" ? /^\{([^{}]+)\}$/.exec(value)?.[1] : undefined;
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const cssName = (path: string) => `--kx-${path.replaceAll(".", "-")}`;

const measure = (value: unknown, units: string[]) =>
  isObject(value) &&
  hasOnly(value, ["value", "unit"]) &&
  isNumber(value.value) &&
  units.includes(value.unit as string);

const plainString = (value: unknown) =>
  typeof value === "string" && value.length > 0 && !/[{}]/.test(value);

// The colour spaces of DTCG 2025.10.
const colorSpaces = new Set(
  "srgb srgb-linear hsl hwb lab lch oklab oklch display-p3 a98-rgb prophoto-rgb rec2020 xyz-d65 xyz-d50".split(
    " ",
  ),
);

/** sRGB components run from 0 to 1, and a hex beside them must be the same colour. */
function srgbAgrees(components: unknown[], hex: unknown): boolean {
  const channels = components.map((c) => (c === "none" ? 0 : (c as number)));
  if (channels.some((c) => c < 0 || c > 1)) return false;
  if (hex === undefined) return true;
  return channels.every((c, i) => {
    const written = parseInt(String(hex).slice(1 + i * 2, 3 + i * 2), 16);
    return Math.abs(written - c * 255) <= 0.5 + 1e-9;
  });
}

/** JSON with sorted keys, so a message does not depend on the order in the file. */
const stable = (value: unknown) =>
  JSON.stringify(value, (_key, v: unknown) =>
    isObject(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => byText(a, b))) : v,
  );

/** Whether a written (non-alias) value has the right shape. Shadows are handled apart. */
const shapes: Record<string, (value: unknown) => boolean> = {
  color: (v) =>
    isObject(v) &&
    hasOnly(v, ["colorSpace", "components", "alpha", "hex"]) &&
    colorSpaces.has(v.colorSpace as string) &&
    Array.isArray(v.components) &&
    v.components.length === 3 &&
    v.components.every((c) => c === "none" || isNumber(c)) &&
    (v.alpha === undefined || (isNumber(v.alpha) && v.alpha >= 0 && v.alpha <= 1)) &&
    (v.hex === undefined || /^#[0-9a-f]{6}$/i.test(String(v.hex))) &&
    (v.colorSpace !== "srgb" || srgbAgrees(v.components, v.hex)),
  dimension: (v) => measure(v, ["px", "rem"]),
  duration: (v) => measure(v, ["ms", "s"]),
  fontWeight: (v) => isNumber(v) && v >= 1 && v <= 1000,
  fontFamily: (v) => (Array.isArray(v) ? v.length > 0 && v.every(plainString) : plainString(v)),
  cubicBezier: (v) =>
    Array.isArray(v) &&
    v.length === 4 &&
    v.every(isNumber) &&
    [v[0], v[2]].every((x) => x >= 0 && x <= 1),
};

/** Reads a shadow value. Returns its aliases, or undefined if the shape is wrong. */
function shadowRefs(value: unknown): Ref[] | undefined {
  const layers = Array.isArray(value) ? value : [value];
  if (layers.length === 0) return undefined;
  const refs: Ref[] = [];
  for (const layer of layers) {
    if (!isObject(layer) || !hasOnly(layer, [...Object.keys(shadowFields), "inset"])) return;
    if (layer.inset !== undefined && typeof layer.inset !== "boolean") return;
    for (const [field, type] of Object.entries(shadowFields)) {
      const target = aliasTarget(layer[field]);
      if (target !== undefined) refs.push({ target, expected: type });
      else if (!shapes[type](layer[field])) return;
    }
  }
  return refs;
}

/** Collects the tokens of one file, reporting anything that is not a group or a token. */
function readFile({ file, data, duplicates = [] }: Source, report: Report): Token[] {
  const tokens: Token[] = [];
  const unknown = (path: string, what: string) => report("unknown-input", path, `${file}: ${what}`);

  function visit(node: Record<string, unknown>, path: string, inherited: string | undefined) {
    const isToken = "$value" in node;
    const type = typeof node.$type === "string" ? node.$type : inherited;
    const allowed = isToken ? tokenKeys : groupKeys;
    if ("$type" in node && typeof node.$type !== "string") unknown(path, "$type is not a string");
    for (const key of Object.keys(node).sort(byText)) {
      if (key.startsWith("$")) {
        if (!allowed.has(key)) unknown(path, `${key} is not supported`);
        continue;
      }
      const child = path ? `${path}.${key}` : key;
      const value = node[key];
      if (isToken) unknown(path, `a token cannot have the child "${key}"`);
      else if (!namePattern.test(key))
        unknown(child, "a name is lowercase letters and digits, joined by single hyphens");
      else if (!isObject(value)) unknown(child, "expected a group or a token");
      else visit(value, child, type);
    }
    if (isToken) tokens.push({ path, file, type, value: node.$value });
  }

  for (const path of duplicates) report("duplicate-path", path, `${file}: written twice`);
  if (isObject(data)) visit(data, "", undefined);
  else unknown(file, "the file is not a JSON object");
  return tokens;
}

/** Checks one set of files that load together, and returns its tokens by path. */
function checkSet(files: Token[][], report: Report): Map<string, Token> {
  const tokens = new Map<string, Token>();
  for (const token of files.flat()) {
    const first = tokens.get(token.path);
    if (first) {
      report("duplicate-path", token.path, `defined in ${first.file} and ${token.file}`);
    } else {
      tokens.set(token.path, token);
    }
  }
  const paths = [...tokens.keys()].sort(byText);

  const names = new Map<string, string>();
  for (const path of paths) {
    const parts = path.split(".");
    for (let end = 1; end < parts.length; end++) {
      const parent = parts.slice(0, end).join(".");
      if (tokens.has(parent)) {
        report("duplicate-path", parent, `is a token, and also a group holding ${path}`);
      }
    }
    const name = cssName(path);
    const other = names.get(name);
    if (other === undefined) names.set(name, path);
    else report("css-collision", other, `${other} and ${path} both become ${name}`);
  }

  const edges = new Map<string, string[]>();
  for (const path of paths) {
    const token = tokens.get(path)!;
    const whole = aliasTarget(token.value);
    const type = typeOf(tokens, path);
    let refs: Ref[] = whole === undefined ? [] : [{ target: whole, expected: token.type }];

    if (token.type === undefined && whole === undefined) {
      report("unknown-input", path, "has no $type");
    } else if (type !== undefined && type !== "shadow" && !Object.hasOwn(shapes, type)) {
      report("unknown-input", path, `has the unknown type "${type}"`);
    } else if (whole === undefined) {
      const inner = type === "shadow" ? shadowRefs(token.value) : undefined;
      if (inner) refs = inner;
      else if (type === "shadow" || !shapes[type!](token.value)) {
        report("bad-value", path, `is not a valid ${type}: ${stable(token.value)}`);
      }
    }

    for (const { target, expected } of refs) {
      if (!tokens.has(target)) {
        report("missing-target", path, `points to ${target}, which does not exist`);
        continue;
      }
      const actual = typeOf(tokens, target);
      if (expected && actual && expected !== actual) {
        report("type-mismatch", path, `expects ${expected} but ${target} is ${actual}`);
      }
    }
    edges.set(
      path,
      refs.map((ref) => ref.target).filter((target) => tokens.has(target)),
    );
  }

  reportCycles(edges, report);
  return tokens;
}

/** A token's type: its own or its group's, otherwise the type of what it points to. */
function typeOf(tokens: Map<string, Token>, path: string): string | undefined {
  const seen = new Set<string>();
  let token = tokens.get(path);
  while (token && !seen.has(token.path)) {
    if (token.type !== undefined) return token.type;
    seen.add(token.path);
    token = tokens.get(aliasTarget(token.value) ?? "");
  }
  return undefined;
}

function reportCycles(edges: Map<string, string[]>, report: Report) {
  const done = new Set<string>();
  const stack: string[] = [];

  function visit(path: string) {
    const start = stack.indexOf(path);
    if (start !== -1) {
      const loop = stack.slice(start);
      const first = loop.indexOf([...loop].sort(byText)[0]);
      const ordered = [...loop.slice(first), ...loop.slice(0, first)];
      report("cycle", ordered[0], [...ordered, ordered[0]].join(" -> "));
      return;
    }
    if (done.has(path)) return;
    stack.push(path);
    for (const target of edges.get(path) ?? []) visit(target);
    stack.pop();
    done.add(path);
  }

  for (const path of edges.keys()) visit(path);
}

export function check(sources: Source[]): Result {
  const found = new Map<string, Finding>();
  // Shared files are checked once per mode, so identical findings are merged.
  const report: Report = (code, path, message) => {
    found.set(JSON.stringify([code, path, message]), { code, path, message });
  };

  const files = [...sources]
    .sort((a, b) => byText(a.file, b.file))
    .map((source) => ({ file: source.file, tokens: readFile(source, report) }));

  const load = (mode: Mode) => {
    const other = modeFile(mode === "light" ? "dark" : "light");
    if (!files.some((f) => f.file === modeFile(mode))) {
      report("unknown-input", modeFile(mode), `the ${mode} mode file is missing`);
    }
    return checkSet(
      files.filter((f) => f.file !== other).map((f) => f.tokens),
      report,
    );
  };
  const sets = { light: load("light"), dark: load("dark") };

  const own = (mode: Mode) =>
    new Set(files.find((f) => f.file === modeFile(mode))?.tokens.map((t) => t.path));
  const light = own("light");
  const dark = own("dark");
  for (const path of new Set([...light, ...dark])) {
    if (!dark.has(path)) report("mode-mismatch", path, "is only in the light file");
    else if (!light.has(path)) report("mode-mismatch", path, "is only in the dark file");
    else {
      const [a, b] = [typeOf(sets.light, path), typeOf(sets.dark, path)];
      if (a !== b) report("mode-mismatch", path, `is ${a} in light and ${b} in dark`);
    }
  }

  const names = (mode: Mode) => [...sets[mode].keys()].map(cssName).sort(byText);
  const findings = [...found.values()].sort(
    (a, b) => byText(a.code, b.code) || byText(a.path, b.path) || byText(a.message, b.message),
  );
  return { findings, names: { light: names("light"), dark: names("dark") } };
}
