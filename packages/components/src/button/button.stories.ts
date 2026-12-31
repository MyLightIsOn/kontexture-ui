import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./define";

const meta: Meta = { title: "Components/Button" };
export default meta;

export const Primary: StoryObj = {
  render: () => html`<kx-button variant="primary">Save</kx-button>`,
};

export const Secondary: StoryObj = {
  render: () => html`<kx-button>Cancel</kx-button>`,
};

export const Danger: StoryObj = {
  render: () => html`<kx-button variant="danger">Delete</kx-button>`,
};

export const Sizes: StoryObj = {
  render: () =>
    html`<kx-button size="sm">Small</kx-button>
      <kx-button size="md">Medium</kx-button>
      <kx-button size="lg">Large</kx-button>`,
};

export const Disabled: StoryObj = {
  render: () =>
    html`<kx-button variant="primary" disabled>Save</kx-button>
      <kx-button disabled>Cancel</kx-button>
      <kx-button variant="danger" disabled>Delete</kx-button>`,
};
