import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const chromium = () => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  instances: [{ browser: "chromium" as const }],
});

// Every story runs as a test, with axe, once in each theme.
const stories = (theme: "light" | "dark") => ({
  plugins: [storybookTest({ configDir: "apps/docs/.storybook", initialGlobals: { theme } })],
  test: { name: `stories-${theme}`, browser: chromium() },
});

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: ["test/**/*.test.ts", "packages/tokens/test/**/*.test.ts"],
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
      stories("light"),
      stories("dark"),
    ],
  },
});
