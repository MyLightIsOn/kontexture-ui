import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect } from "storybook/test";
import { scalesPage } from "./scales";

const meta: Meta = { title: "Tokens/Scales" };
export default meta;

export const All: StoryObj = {
  render: scalesPage,
  play: async ({ canvasElement }) => {
    const row = (path: string) => canvasElement.querySelector(`[data-path="${path}"]`);
    await expect(row("shadow.floating")).toBeInTheDocument();
    await expect(row("motion.feedback.duration")).toHaveTextContent("100ms");
  },
};
