import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, spyOn, userEvent, waitFor, within } from "storybook/test";
import { filterable, modeTable } from "./page";
import { semanticColors } from "./rows";
import { sources } from "./sources";

const meta: Meta = { title: "Tokens/Semantic colors" };
export default meta;

const render = () => filterable(semanticColors(sources), (group) => modeTable(group, "color"));

export const All: StoryObj = { render };

// The rest are tests. "!dev" keeps them out of the sidebar.
const test = { render, tags: ["!dev"] };

export const Filters: StoryObj = {
  ...test,
  play: async ({ canvasElement }) => {
    const filter = within(canvasElement).getByLabelText("Filter by name");
    const rows = () => canvasElement.querySelectorAll("tbody tr");

    await userEvent.type(filter, "var(--kx-color-text-primary)");
    await expect(rows()).toHaveLength(1);

    await userEvent.clear(filter);
    await userEvent.type(filter, "zzz");
    // Announced, and clear that only this page was searched.
    await expect(
      within(canvasElement).getByText('No token on this page matches "zzz".'),
    ).toHaveAttribute("role", "status");
    await expect(canvasElement.querySelectorAll("table")).toHaveLength(0);
  },
};

const copyCanvas = async (canvasElement: HTMLElement) => {
  const button = within(canvasElement).getByRole("button", {
    name: "Copy var(--kx-color-surface-canvas)",
  });
  await userEvent.click(button);
  return button;
};

export const Copies: StoryObj = {
  ...test,
  play: async ({ canvasElement }) => {
    const write = spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const button = await copyCanvas(canvasElement);
    await expect(write).toHaveBeenCalledWith("var(--kx-color-surface-canvas)");
    await waitFor(() => expect(button).toHaveTextContent("Copied"));
  },
};

export const CopyRefused: StoryObj = {
  ...test,
  play: async ({ canvasElement }) => {
    spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    const button = await copyCanvas(canvasElement);
    await waitFor(() => expect(button).toHaveTextContent("Copy failed"));
  },
};

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

export const CopiesTwice: StoryObj = {
  ...test,
  play: async ({ canvasElement }) => {
    spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const button = await copyCanvas(canvasElement);
    await pause(1200);
    await userEvent.click(button);
    // Past the first click's two seconds, inside the second's.
    await pause(1200);
    await expect(button).toHaveTextContent("Copied");
    // Then both reset, so the next copy is announced again.
    await waitFor(() => expect(button).not.toHaveTextContent("Copied"), { timeout: 2000 });
    await expect(canvasElement.querySelector(".tk .status")).toBeEmptyDOMElement();
  },
};

export const Headings: StoryObj = {
  ...test,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Surface" })).toBeInTheDocument();
    await expect(canvas.getByRole("region", { name: "Surface tokens" })).toBeInTheDocument();
  },
};

export const Modes: StoryObj = {
  ...test,
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector('tr[data-path="color.surface.panel"]')!;
    const swatch = (mode: string) => {
      const sample = row.querySelector(`docs-mode-sample[mode="${mode}"]`)!;
      return getComputedStyle(sample.shadowRoot!.querySelector(".swatch")!).backgroundColor;
    };
    // Each column keeps its own mode, whichever theme the toolbar is on.
    await waitFor(() => expect(swatch("light")).toBe("rgb(255, 255, 255)"));
    await expect(swatch("dark")).not.toBe("rgb(255, 255, 255)");
  },
};

// Hidden text that escapes a table's scrolling frame widens the whole page on a narrow screen.
export const HiddenText: StoryObj = {
  ...test,
  play: async ({ canvasElement }) => {
    const hidden = canvasElement.querySelector<HTMLElement>("button .hidden")!;
    await expect(hidden.offsetParent).toBe(hidden.closest(".scroll"));
  },
};
