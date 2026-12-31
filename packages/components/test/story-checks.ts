// Checks every story gets on top of axe, from `apps/docs/.storybook/preview.ts`.
import axe from "axe-core";
import { invisibleText } from "./axe-results";

export function storyProblems(canvas: Element): string[] {
  // Under Vitest the story is rendered into a wrapper inside the canvas.
  const root = canvas.querySelector(":scope > #root-inner") ?? canvas;
  if (!root.firstElementChild) return ["The story rendered no element."];
  const tags = [...root.querySelectorAll(":not(:defined)")].map((element) => element.localName);
  return [...new Set(tags)].map((tag) => `<${tag}> is not registered. Import its define file.`);
}

// Runs the one rule itself: the accessibility addon's report does not exist yet at this point.
export async function invisibleTextProblems(canvas: Element): Promise<string[]> {
  const { incomplete } = await axe.run(canvas, { runOnly: ["color-contrast"] });
  return incomplete
    .flatMap((result) => invisibleText(result).nodes)
    .map((node) => `Text is the same colour as its background: ${node.target.flat().join(" ")}`);
}
