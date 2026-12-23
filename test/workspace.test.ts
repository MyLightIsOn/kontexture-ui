import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

interface Manifest {
  private?: boolean;
  scripts?: Record<string, string>;
}

const root = resolve(import.meta.dirname, "..");

// Ask pnpm which packages exist, so a new workspace folder is covered too.
const listed = JSON.parse(
  execFileSync("pnpm", ["-r", "list", "--depth", "-1", "--json"], { cwd: root, encoding: "utf8" }),
) as { name: string; path: string }[];

const packages = listed.filter((pkg) => resolve(pkg.path) !== root);

describe("workspace packages", () => {
  it("are found", () => {
    expect(packages.length).toBeGreaterThanOrEqual(5);
  });

  describe.each(packages)("$name", ({ path }) => {
    const manifest = JSON.parse(readFileSync(join(path, "package.json"), "utf8")) as Manifest;

    it("is private", () => {
      expect(manifest.private).toBe(true);
    });

    it("has a typecheck script, so pnpm -r typecheck does not skip it", () => {
      expect(manifest.scripts?.typecheck).toBeTruthy();
    });
  });
});
