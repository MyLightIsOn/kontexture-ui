import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./define";

const meta: Meta = { title: "Components/Field" };
export default meta;

export const Default: StoryObj = {
  render: () => html`<kx-field label="Email" type="email"></kx-field>`,
};

export const Description: StoryObj = {
  render: () => html`<kx-field label="Email" description="We never share it."></kx-field>`,
};

export const Error: StoryObj = {
  render: () =>
    html`<kx-field
      label="Email"
      value="ada"
      description="We never share it."
      error="Enter an email address, such as ada@example.com."
    ></kx-field>`,
};

export const Disabled: StoryObj = {
  render: () => html`<kx-field label="Email" value="ada@example.com" disabled></kx-field>`,
};

export const ReadOnly: StoryObj = {
  render: () => html`<kx-field label="Email" value="ada@example.com" readonly></kx-field>`,
};

export const Required: StoryObj = {
  render: () => html`<kx-field label="Email" required></kx-field>`,
};

export const Password: StoryObj = {
  render: () => html`<kx-field label="Password" type="password" autocomplete="off"></kx-field>`,
};

export const Sizes: StoryObj = {
  render: () =>
    html`<kx-field label="Small" size="sm"></kx-field>
      <kx-field label="Medium" size="md"></kx-field>
      <kx-field label="Large" size="lg"></kx-field>`,
};

export const Placeholder: StoryObj = {
  render: () => html`<kx-field label="Email" placeholder="ada@example.com"></kx-field>`,
};
