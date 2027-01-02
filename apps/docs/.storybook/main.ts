import type { StorybookConfig } from "@storybook/web-components-vite";

const config: StorybookConfig = {
  framework: "@storybook/web-components-vite",
  // Stories sit beside the component they show.
  stories: ["../../../packages/components/src/**/*.stories.ts", "../src/**/*.stories.ts"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-vitest"],
  core: { disableTelemetry: true },
  // Bundled up front, so Vite does not reload a test part way through a first run.
  viteFinal: (vite) => ({
    ...vite,
    optimizeDeps: {
      ...vite.optimizeDeps,
      include: [...(vite.optimizeDeps?.include ?? []), "lit/directives/repeat.js"],
    },
  }),
};

export default config;
