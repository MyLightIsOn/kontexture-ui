import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, userEvent, within } from "storybook/test";
import { typographyPage } from "./typography";

const meta: Meta = { title: "Tokens/Typography" };
export default meta;

export const All: StoryObj = {
  render: typographyPage,
  play: async ({ canvasElement }) => {
    const size = canvasElement.querySelector('[data-path="typography.body.font-size"]');
    await expect(size).toHaveTextContent("14px");
  },
};

export const Filters: StoryObj = {
  render: typographyPage,
  tags: ["!dev"],
  play: async ({ canvasElement }) => {
    // One property matches, and the whole role stays.
    const filter = within(canvasElement).getByLabelText("Filter by name");
    await userEvent.type(filter, "var(--kx-typography-body-font-size)");
    await expect(canvasElement.querySelectorAll("tbody tr")).toHaveLength(1);
    await expect(
      canvasElement.querySelector('[data-path="typography.body.font-weight"]'),
    ).toBeInTheDocument();
  },
};
