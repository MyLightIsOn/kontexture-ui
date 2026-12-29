import { afterEach, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import "../src/template/define";
import type { KxTemplate } from "../src/template/template";
import { styles } from "../src/template/styles";
import { expectNoViolations } from "./a11y";

// The template is what a new component is copied from, so it is tested like a component.
const mounted: Element[] = [];

function mount(html: string) {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  mounted.push(container);
  const element = container.querySelector<KxTemplate>("kx-template")!;
  const changes: boolean[] = [];
  container.addEventListener("kx-change", (event) => {
    changes.push((event as CustomEvent<{ pressed: boolean }>).detail.pressed);
  });
  return { container, element, changes };
}

const inner = (element: Element) => element.shadowRoot!.querySelector("button")!;
const data = (container: Element) => [...new FormData(container.querySelector("form")!)];

afterEach(() => {
  for (const element of mounted.splice(0)) element.remove();
});

it("starts unpressed", () => {
  const { element } = mount("<kx-template>Bold</kx-template>");
  expect(element.pressed).toBe(false);
  expect(inner(element).ariaPressed).toBe("false");
});

it("toggles on click, Enter and Space, and says so", async () => {
  const { element, changes } = mount("<kx-template>Bold</kx-template>");
  await userEvent.click(element);
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard(" ");
  expect(changes).toEqual([true, false, true]);
  await element.updateComplete;
  expect(inner(element).ariaPressed).toBe("true");
});

it("says nothing when a caller sets the property", async () => {
  const { element, changes } = mount("<kx-template>Bold</kx-template>");
  element.pressed = true;
  expect(element.hasAttribute("pressed")).toBe(true);
  await element.updateComplete;
  expect(inner(element).ariaPressed).toBe("true");
  expect(changes).toEqual([]);
});

it("does nothing while disabled", () => {
  const { element, changes } = mount("<kx-template disabled>Bold</kx-template>");
  element.click();
  expect([element.pressed, changes]).toEqual([false, []]);
});

it("sends its value with the form only while pressed", () => {
  const { container, element } = mount(
    '<form><kx-template name="style" value="bold">Bold</kx-template></form>',
  );
  expect(data(container)).toEqual([]);
  element.pressed = true;
  expect(data(container)).toEqual([["style", "bold"]]);
  element.value = "heavy";
  expect(data(container)).toEqual([["style", "heavy"]]);
});

it("goes back to how it started when the form is reset", () => {
  const { container, element } = mount(
    '<form><kx-template name="style" pressed>Bold</kx-template></form>',
  );
  element.pressed = false;
  container.querySelector("form")!.reset();
  expect(element.pressed).toBe(true);
  expect(data(container)).toEqual([["style", "on"]]);
});

it("follows a disabled fieldset", async () => {
  const { element } = mount("<fieldset disabled><kx-template>Bold</kx-template></fieldset>");
  await element.updateComplete;
  expect(inner(element).disabled).toBe(true);
});

it("takes its name from an outside label", async () => {
  mount('<label for="t">Bold text</label><kx-template id="t">B</kx-template>');
  await expect.element(page.getByRole("button", { name: "Bold text" })).toBeInTheDocument();
});

it("styles from semantic tokens only", () => {
  expect(styles.cssText).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsl|oklch|--kx-primitive-/i);
});

it("has no axe violations in either theme", async () => {
  await expectNoViolations(
    "<kx-template>Off</kx-template><kx-template pressed>On</kx-template>" +
      "<kx-template disabled>Disabled</kx-template>",
  );
});
