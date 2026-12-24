import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { check } from "../src/check";
import { loadSources } from "../src/load";

const pkg = resolve(import.meta.dirname, "..");
const sources = loadSources(join(pkg, "tokens"));
const modes = ["light", "dark"] as const;
type Mode = (typeof modes)[number];

interface Block {
  selector: string;
  declarations: Record<string, string>;
}

function blocks(css: string): Block[] {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g);
  return [...rules].map(([, selector, body]) => ({
    selector: selector.trim(),
    declarations: Object.fromEntries(
      body
        .split(";")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const colon = line.indexOf(":");
          return [line.slice(0, colon), line.slice(colon + 1).trim()];
        }),
    ),
  }));
}

function build(args: string[] = [], env: Record<string, string> = {}) {
  execFileSync("pnpm", ["exec", "tz", "build", ...args], {
    cwd: pkg,
    stdio: "pipe",
    env: { ...process.env, ...env },
  });
}

const dist = join(pkg, "dist", "tokens.css");
const modified = () => (existsSync(dist) ? statSync(dist).mtimeMs : undefined);

let temp: string;
let first: string;
let second: string;
const perMode = {} as Record<Mode, Block[]>;

/**
 * Builds the given files as one flat set, with no mode switching, using the package's CSS plugin.
 * Terrazzo writes nothing for `permutations` without a resolver file, so this makes a small one.
 */
function buildFlat(name: string, files: string[]): Block[] {
  const plugin = pathToFileURL(join(pkg, "build", "css.js")).href;
  const resolver = join(temp, `${name}.resolver.json`);
  writeFileSync(
    resolver,
    JSON.stringify({
      version: "2025.10",
      sets: { all: { sources: files.map((file) => ({ $ref: relative(temp, file) })) } },
      resolutionOrder: [{ $ref: "#/sets/all" }],
    }),
  );
  const config = join(temp, `${name}.config.js`);
  writeFileSync(
    config,
    `import { defineConfig } from "@terrazzo/cli";
import { kxCss } from ${JSON.stringify(plugin)};

const prepare = (css) => ":root {\\n  " + css + "\\n}";

export default defineConfig({
  tokens: [${JSON.stringify(resolver)}],
  outDir: ${JSON.stringify(`${join(temp, name)}/`)},
  plugins: [kxCss({ permutations: [{ input: {}, prepare }] })],
});
`,
  );
  build(["--config", config]);
  return blocks(readFileSync(join(temp, name, "tokens.css"), "utf8"));
}

let distBefore: number | undefined;

beforeAll(() => {
  temp = mkdtempSync(join(pkg, ".build-test-"));
  distBefore = modified();
  // The real config, writing to the temporary folder instead of dist/.
  const out = join(temp, "resolver");
  const buildReal = () => {
    build([], { KX_OUT_DIR: `${out}/` });
    return readFileSync(join(out, "tokens.css"), "utf8");
  };
  first = buildReal();
  second = buildReal();

  // The same tokens built one mode at a time, from a plain list of files.
  for (const mode of modes) {
    const files = ["primitive.color", "primitive.scale", "semantic.base", `semantic.${mode}`].map(
      (name) => join(pkg, "tokens", `${name}.tokens.json`),
    );
    perMode[mode] = buildFlat(mode, files);
  }
}, 60_000);

afterAll(() => {
  if (temp) rmSync(temp, { recursive: true, force: true });
});

describe("the CSS build", () => {
  it("writes a light block then a dark block", () => {
    expect(blocks(first).map((block) => block.selector)).toEqual([
      ":root, :host",
      ':root[data-kx-theme="dark"], :host([data-kx-theme="dark"])',
    ]);
    expect(first).not.toContain("prefers-color-scheme");
  });

  it.each(modes)("matches the per-mode build in %s", (mode) => {
    const { "color-scheme": scheme, ...fromResolver } =
      blocks(first)[modes.indexOf(mode)].declarations;
    expect(scheme).toBe(mode);
    expect(perMode[mode]).toHaveLength(1);
    expect(fromResolver).toEqual(perMode[mode][0].declarations);
    expect(Object.keys(fromResolver).sort()).toEqual(check(sources).names[mode]);
  });

  it("writes sizes in rem", () => {
    expect(first).not.toMatch(/\dpx\b/);
  });

  it("converts px to rem and leaves rem alone", () => {
    const size = (value: number, unit: string) => ({ value, unit });
    const tokens = {
      px: { $type: "dimension", $value: size(16, "px") },
      rem: { $type: "dimension", $value: size(1, "rem") },
      shadow: {
        $type: "shadow",
        $value: {
          color: { colorSpace: "srgb", components: [0, 0, 0] },
          offsetX: size(0, "px"),
          offsetY: size(1, "rem"),
          blur: size(32, "px"),
          spread: size(2, "rem"),
        },
      },
    };
    const file = join(temp, "units.tokens.json");
    writeFileSync(file, JSON.stringify(tokens));

    const [{ declarations }] = buildFlat("units", [file]);
    expect(declarations["--kx-px"]).toBe("1rem");
    expect(declarations["--kx-rem"]).toBe("1rem");
    expect(declarations["--kx-shadow"]).toMatch(/^0(rem)? 1rem 2rem 2rem /);
  });

  it("leaves dist/ alone when run by the tests", () => {
    expect(modified()).toBe(distBefore);
  });

  it("is byte-identical on a second run", () => {
    expect(second).toBe(first);
  });

  it("lists every token file in the resolver", () => {
    const resolver = readFileSync(join(pkg, "tokens", "kx.resolver.json"), "utf8");
    const refs = [...resolver.matchAll(/"\$ref":\s*"([^"]+\.tokens\.json)"/g)].map((m) => m[1]);
    expect(refs.sort()).toEqual(sources.map((source) => source.file));
  });
});

describe("the check before the build", () => {
  const run = (dir: string) =>
    spawnSync(process.execPath, [join(pkg, "build", "check.js"), dir], { encoding: "utf8" });

  it("passes on the real tokens without printing anything", () => {
    const result = run(join(pkg, "tokens"));
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  it("fails on a token the build would silently leave out", () => {
    const dir = join(temp, "broken");
    cpSync(join(pkg, "tokens"), dir, { recursive: true });
    writeFileSync(join(dir, "extra.tokens.json"), '{ "odd": { "$type": "nope", "$value": 1 } }');
    const result = run(dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('odd has the unknown type "nope"');
  });
});
