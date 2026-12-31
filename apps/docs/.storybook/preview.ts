import "@kontexture/tokens/tokens.css";
import type { Preview } from "@storybook/web-components-vite";

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Color theme",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "light" },
  decorators: [
    (story, { globals }) => {
      const root = document.documentElement;
      if (globals.theme === "dark") root.dataset.kxTheme = "dark";
      else delete root.dataset.kxTheme;
      // Contrast has to be judged on a real surface, so the page uses the tokens an app would.
      document.body.style.background = "var(--kx-color-surface-canvas)";
      document.body.style.color = "var(--kx-color-text-primary)";
      return story();
    },
  ],
  // A violation fails the story's test.
  parameters: { a11y: { test: "error" } },
};

export default preview;
