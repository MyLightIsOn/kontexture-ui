import { afterEach, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import "../src/field/define";
import type { KxField } from "../src/field/field";
import { styles } from "../src/field/styles";
import { expectNoViolations } from "./a11y";

const mounted: Element[] = [];

async function mount(html: string) {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  mounted.push(container);
  const element = container.querySelector<KxField>("kx-field, kx-field-later")!;
  await element.updateComplete;
  return { container, element };
}

const part = (element: Element, selector: string) =>
  element.shadowRoot!.querySelector<HTMLElement>(selector);
const inner = (element: Element) => element.shadowRoot!.querySelector("input")!;
const textbox = (name: string) => page.getByRole("textbox", { name, exact: true });

afterEach(() => {
  for (const element of mounted.splice(0)) element.remove();
});

const full =
  '<kx-field label="Selector" description="A CSS selector" error="Enter a selector"></kx-field>';

it("has defaults", async () => {
  const { element } = await mount("<kx-field></kx-field>");
  expect([element.label, element.description, element.error]).toEqual(["", "", ""]);
  expect([element.value, element.type, element.size]).toEqual(["", "text", "md"]);
});

it("names its input with its label, which focuses it", async () => {
  const { element } = await mount('<kx-field label="Selector"></kx-field>');
  await expect.element(textbox("Selector")).toBeInTheDocument();
  await userEvent.click(part(element, "label")!);
  expect(element.shadowRoot!.activeElement).toBe(inner(element));
});

it("keeps every reference inside its own root", async () => {
  const { element } = await mount(full);
  const input = inner(element);
  const ids = [
    part(element, "label")!.getAttribute("for")!,
    ...input.getAttribute("aria-describedby")!.split(" "),
  ];
  expect(ids).toHaveLength(3);
  for (const id of ids) expect(element.shadowRoot!.getElementById(id)).not.toBeNull();
});

it("describes its input with the description and the error", async () => {
  const { element } = await mount(full);
  await expect
    .element(textbox("Selector"))
    .toHaveAccessibleDescription("A CSS selector Enter a selector");
  expect(inner(element).ariaInvalid).toBe("true");
});

it("drops the references when there is nothing to point at", async () => {
  const { element } = await mount(full);
  element.error = "";
  await element.updateComplete;
  expect(inner(element).ariaInvalid).toBeNull();
  await expect.element(textbox("Selector")).toHaveAccessibleDescription("A CSS selector");
  element.description = "";
  await element.updateComplete;
  expect(inner(element).hasAttribute("aria-describedby")).toBe(false);
  expect(part(element, "#description")).toBeNull();
});

it("announces an error that appears, from a live region that was already there", async () => {
  const { element } = await mount('<kx-field label="Selector"></kx-field>');
  const region = part(element, "[aria-live=polite]")!;
  expect(region.textContent).toBe("");
  expect(getComputedStyle(region).display).not.toBe("none");
  element.error = "Enter a selector";
  await element.updateComplete;
  expect(part(element, "[aria-live=polite]")).toBe(region);
  expect(region.textContent!.trim()).toBe("Enter a selector");
});

it("takes no room for an error it does not have", async () => {
  const { element } = await mount('<kx-field label="Selector"></kx-field>');
  const bottom = (node: Element) => node.getBoundingClientRect().bottom;
  expect(bottom(element)).toBe(bottom(inner(element)));
});

it("shows an error with text, an icon and a heavier border, not color alone", async () => {
  const { element } = await mount('<kx-field label="Selector"></kx-field>');
  expect(getComputedStyle(inner(element)).borderTopWidth).toBe("1px");
  element.error = "Enter a selector";
  await element.updateComplete;
  expect(getComputedStyle(inner(element)).borderTopWidth).toBe("2px");
  expect(part(element, "#error svg")!.getAttribute("aria-hidden")).toBe("true");
  expect(element.getBoundingClientRect().height).toBeGreaterThan(0);
});

it("is focused and named by a native label outside it", async () => {
  const { container, element } = await mount(
    '<label for="f">Outside name</label><kx-field id="f"></kx-field>',
  );
  await userEvent.click(container.querySelector("label")!);
  expect(document.activeElement).toBe(element);
  expect(element.shadowRoot!.activeElement).toBe(inner(element));
  await expect.element(textbox("Outside name")).toBeInTheDocument();
});

it("takes aria-label over its own label, as a native control would", async () => {
  await mount('<kx-field label="Selector" aria-label="CSS selector"></kx-field>');
  await expect.element(textbox("CSS selector")).toBeInTheDocument();
});

it("takes part in a form", async () => {
  const { container, element } = await mount(
    '<form><kx-field label="Selector" name="selector" value="main" required></kx-field></form>',
  );
  const form = container.querySelector("form")!;
  await userEvent.fill(inner(element), "nav");
  expect([...new FormData(form)]).toEqual([["selector", "nav"]]);
  form.reset();
  expect(element.value).toBe("main");
  element.value = "";
  expect(form.checkValidity()).toBe(false);
});

it("leaves its attribute alone while the user types", async () => {
  const { element } = await mount('<kx-field label="Selector" value="main"></kx-field>');
  await userEvent.fill(inner(element), "nav");
  expect([element.value, element.getAttribute("value")]).toEqual(["nav", "main"]);
});

it("keeps what was typed when its error changes", async () => {
  const { element } = await mount('<kx-field label="Selector"></kx-field>');
  await userEvent.fill(inner(element), "nav");
  element.error = "No match";
  await element.updateComplete;
  expect([element.value, inner(element).value]).toEqual(["nav", "nav"]);
});

it("can be a password field", async () => {
  const { element } = await mount('<kx-field label="Password" type="password"></kx-field>');
  expect(inner(element).type).toBe("password");
});

it("sends one input event for each change the user makes", async () => {
  const { container, element } = await mount('<kx-field label="Selector"></kx-field>');
  const values: string[] = [];
  container.addEventListener("input", () => values.push(element.value));
  await userEvent.click(inner(element));
  await userEvent.keyboard("ab");
  expect(values).toEqual(["a", "ab"]);
});

it("follows a disabled fieldset", async () => {
  const { element } = await mount('<fieldset disabled><kx-field label="A"></kx-field></fieldset>');
  expect(inner(element).disabled).toBe(true);
});

it("keeps properties set before it is defined", async () => {
  const container = document.createElement("div");
  container.innerHTML = "<kx-field-later></kx-field-later>";
  document.body.append(container);
  mounted.push(container);
  const element = container.querySelector("kx-field-later") as KxField;
  Object.assign(element, { label: "Late", description: "Later", error: "Latest" });
  const Base = customElements.get("kx-field")!;
  customElements.define("kx-field-later", class extends Base {});
  await expect.element(textbox("Late")).toHaveAccessibleDescription("Later Latest");
});

it("keeps each field's references to itself", async () => {
  await mount(
    '<kx-field label="One" error="First"></kx-field><kx-field label="Two" error="Second"></kx-field>',
  );
  await expect.element(textbox("One")).toHaveAccessibleDescription("First");
  await expect.element(textbox("Two")).toHaveAccessibleDescription("Second");
});

it("styles from semantic tokens only", () => {
  const css = styles.map((each) => each.cssText).join("");
  expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsl|oklch|--kx-primitive-/i);
});

it("has no axe violations in either theme", async () => {
  await expectNoViolations(
    full +
      '<kx-field label="Plain" placeholder="Hint"></kx-field>' +
      '<kx-field label="Disabled" description="Off" disabled value="Off"></kx-field>',
  );
  for (const surface of ["canvas", "panel", "raised", "sunken"]) {
    await expectNoViolations(
      `<div style="background: var(--kx-color-surface-${surface})">${full}</div>`,
    );
  }
});
