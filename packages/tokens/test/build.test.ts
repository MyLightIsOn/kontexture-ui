import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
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

function build(...args: string[]) {
  execFileSync("pnpm", ["exec", "tz", "build", ...args], { cwd: pkg, stdio: "pipe" });
}

let temp: string;
let first: string;
let second: string;
const perMode = {} as Record<Mode, Block[]>;

/** Builds the given files with the package's CSS plugin, in a folder under `temp`. */
function buildWithoutResolver(name: string, files: string[]): Block[] {
  const plugin = pathToFileURL(join(pkg, "build", "css.js")).href;
  const config = join(temp, `${name}.config.js`);
  writeFileSync(
    config,
    `import { defineConfig } from "@terrazzo/cli";
import { kxCss } from ${JSON.stringify(plugin)};

export default defineConfig({
  tokens: ${JSON.stringify(files)},
  outDir: ${JSON.stringify(`${join(temp, name)}/`)},
  plugins: [kxCss({ baseSelector: ":root, :host" })],
});
`,
  );
  build("--config", config);
  return blocks(readFileSync(join(temp, name, "tokens.css"), "utf8"));
}

beforeAll(() => {
  const output = join(pkg, "dist", "tokens.css");
  rmSync(output, { force: true });
  build();
  first = readFileSync(output, "utf8");
  build();
  second = readFileSync(output, "utf8");

  // The same tokens built one mode at a time, without the resolver file.
  temp = mkdtempSync(join(pkg, ".build-test-"));
  for (const mode of modes) {
    const files = ["primitive.color", "primitive.scale", "semantic.base", `semantic.${mode}`].map(
      (name) => join(pkg, "tokens", `${name}.tokens.json`),
    );
    perMode[mode] = buildWithoutResolver(mode, files);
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

    const [{ declarations }] = buildWithoutResolver("units", [file]);
    expect(declarations["--kx-px"]).toBe("1rem");
    expect(declarations["--kx-rem"]).toBe("1rem");
    expect(declarations["--kx-shadow"]).toMatch(/^0(rem)? 1rem 2rem 2rem /);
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
