import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./define";

const meta: Meta = { title: "Components/Input" };
export default meta;

export const Default: StoryObj = {
  render: () => html`<label for="default">Name</label> <kx-input id="default"></kx-input>`,
};

export const Sizes: StoryObj = {
  render: () =>
    html`<label for="sm">Small</label> <kx-input id="sm" size="sm"></kx-input>
      <label for="md">Medium</label> <kx-input id="md" size="md"></kx-input>
      <label for="lg">Large</label> <kx-input id="lg" size="lg"></kx-input>`,
};

export const Disabled: StoryObj = {
  render: () =>
    html`<label for="disabled">Name</label>
      <kx-input id="disabled" value="Ada Lovelace" disabled></kx-input>`,
};

export const ReadOnly: StoryObj = {
  render: () =>
    html`<label for="readonly">Name</label>
      <kx-input id="readonly" value="Ada Lovelace" readonly></kx-input>`,
};

export const Password: StoryObj = {
  render: () =>
    html`<label for="password">Password</label>
      <kx-input id="password" type="password" autocomplete="off"></kx-input>`,
};
