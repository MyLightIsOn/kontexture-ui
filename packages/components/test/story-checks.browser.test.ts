import { expect, test } from "vitest";
import { invisibleTextProblems, storyProblems } from "./story-checks";

function canvas(markup: string): Element {
  const element = document.createElement("div");
  element.innerHTML = markup;
  return element;
}

test("a story that renders nothing is a problem", () => {
  expect(storyProblems(canvas("<!---->"))).toEqual(["The story rendered no element."]);
});

test("an element that was never registered is a problem", () => {
  expect(storyProblems(canvas("<p><kx-never-defined></kx-never-defined></p>"))).toEqual([
    "<kx-never-defined> is not registered. Import its define file.",
  ]);
});

test("plain markup has no problem", () => {
  expect(storyProblems(canvas("<p>Text</p>"))).toEqual([]);
});

test("the wrapper Storybook's tests add does not count as content", () => {
  expect(storyProblems(canvas('<div id="root-inner"><!----></div>'))).toEqual([
    "The story rendered no element.",
  ]);
});

test("text the same colour as its background is a problem", async () => {
  const element = canvas('<p id="hidden" style="color:#777;background:#777">Hidden</p>');
  document.body.append(element);
  try {
    expect(await invisibleTextProblems(element)).toEqual([
      "Text is the same colour as its background: #hidden",
    ]);
  } finally {
    element.remove();
  }
});
