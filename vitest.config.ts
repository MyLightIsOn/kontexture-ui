import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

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
        optimizeDeps: { include: ["axe-core"] },
        test: {
          name: "browser",
          include: ["packages/components/test/**/*.browser.test.ts"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
