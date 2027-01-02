import { fileURLToPath } from "node:url";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const chromium = () => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  instances: [{ browser: "chromium" as const }],
});

// Absolute, because Storybook starts Vitest from `apps/docs`.
const configDir = fileURLToPath(new URL("apps/docs/.storybook", import.meta.url));

const stories = (name: string, theme: "light" | "dark") => ({
  plugins: [storybookTest({ configDir, initialGlobals: { theme } })],
  test: { name, browser: chromium() },
});

// Every story runs as a test, with axe, once in each theme. The "Run tests" button in Storybook
// cannot tell two story projects apart, so it gets one, in light.
const storyProjects =
  process.env.VITEST_STORYBOOK === "true"
    ? [stories("stories", "light")]
    : [stories("stories-light", "light"), stories("stories-dark", "dark")];

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: [
            "test/**/*.test.ts",
            "packages/tokens/test/**/*.test.ts",
            "apps/docs/test/**/*.test.ts",
          ],
        },
      },
      {
        // Bundled up front, so Vite does not reload a test part way through a first run.
        // Rooted in the package, where axe-core is installed, so the name below resolves.
        root: "packages/components",
        optimizeDeps: { include: ["axe-core"] },
        test: {
          name: "browser",
          include: ["test/**/*.browser.test.ts"],
          browser: chromium(),
        },
      },
      ...storyProjects,
    ],
  },
});
