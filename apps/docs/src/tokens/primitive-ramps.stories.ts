import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect } from "storybook/test";
import { filterable, plainTable, swatch } from "./page";
import { primitiveRamps } from "./rows";
import { sources } from "./sources";

const meta: Meta = { title: "Tokens/Primitive ramps" };
export default meta;

export const All: StoryObj = {
  render: () =>
    filterable(
      primitiveRamps(sources),
      (group) => plainTable(group, (row) => swatch(`background: var(${row.cssVar})`)),
      { note: "Components use semantic tokens, not these." },
    ),
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector('[data-path="primitive.color.sand.100"]');
    await expect(row).toHaveTextContent("#F4F0E8");
    await expect(canvasElement).toHaveTextContent("Components use semantic tokens, not these.");
  },
};
