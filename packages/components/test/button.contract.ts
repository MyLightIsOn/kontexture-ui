import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { KxButton } from "../src/button/button";
import { styles } from "../src/button/styles";
import { expectNoViolations } from "./a11y";

const variants = ["primary", "secondary", "danger"] as const;
const sizes = ["sm", "md", "lg"] as const;
const heights = { sm: 28, md: 32, lg: 40 };

/**
 * What a user or caller can observe about Button. It takes the tag name, so another build of the
 * same component can run the same tests.
 */
export function describeButton(tag: string) {
  const mounted: Element[] = [];

  function mount<T extends Element = KxButton>(html: string): T {
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    mounted.push(container);
    return container.firstElementChild as T;
  }

  const button = (attributes = "", label = "Save") =>
    mount(`<${tag} ${attributes}>${label}</${tag}>`);
  const inner = (element: Element) => element.shadowRoot!.querySelector("button")!;
  const height = (element: Element) => element.getBoundingClientRect().height;

  function countClicks(element: Element) {
    const count = { value: 0 };
    element.addEventListener("click", () => count.value++);
    return count;
  }

  describe(tag, () => {
    afterEach(() => {
      for (const element of mounted.splice(0)) element.remove();
    });

    it("has defaults", () => {
      const element = button();
      expect([element.variant, element.size, element.type, element.disabled]).toEqual([
        "secondary",
        "md",
        "button",
        false,
      ]);
      expect(inner(element).type).toBe("button");
    });

    it("treats unknown values as the defaults", () => {
      const element = button('variant="x" size="x" type="x"');
      expect([element.variant, element.size, element.type]).toEqual(["secondary", "md", "button"]);
      expect(height(element)).toBe(32);
    });

    it.each(sizes)("is the right height at size %s", (size) => {
      expect(height(button(`size="${size}"`))).toBe(heights[size]);
    });

    it("is md height with no size", () => {
      expect(height(button())).toBe(32);
    });

    it("is at least the minimum target wide", () => {
      const element = button('aria-label="Go"', "");
      expect(element.getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
    });

    it("reflects properties to attributes", () => {
      const element = button();
      element.variant = "danger";
      element.size = "lg";
      element.type = "submit";
      element.disabled = true;
      expect(element.getAttribute("variant")).toBe("danger");
      expect(element.getAttribute("size")).toBe("lg");
      expect(element.getAttribute("type")).toBe("submit");
      expect(element.hasAttribute("disabled")).toBe(true);
      element.disabled = false;
      expect(element.hasAttribute("disabled")).toBe(false);
    });

    it("keeps a property set before the element is defined", () => {
      const later = `${tag}-later`;
      const element = mount<KxButton>(`<${later}></${later}>`);
      element.variant = "danger";
      const Base = customElements.get(tag)!;
      customElements.define(later, class extends Base {});
      expect(element.variant).toBe("danger");
      expect(element.getAttribute("variant")).toBe("danger");
    });

    it("takes its name from its content", async () => {
      button();
      await expect.element(page.getByRole("button", { name: "Save" })).toBeInTheDocument();
    });

    it("passes aria-label to the inner button", () => {
      const element = button('aria-label="Save draft"');
      expect(inner(element).ariaLabel).toBe("Save draft");
      element.setAttribute("aria-label", "Save all");
      expect(inner(element).ariaLabel).toBe("Save all");
      element.removeAttribute("aria-label");
      expect(inner(element).ariaLabel).toBeNull();
    });

    it("clicks on Enter and Space", async () => {
      const clicks = countClicks(button());
      await userEvent.tab();
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard(" ");
      expect(clicks.value).toBe(2);
    });

    it("shows a focus ring from the keyboard", async () => {
      const element = button();
      await userEvent.tab();
      expect(document.activeElement).toBe(element);
      const style = getComputedStyle(inner(element));
      expect([style.outlineStyle, style.outlineWidth]).toEqual(["solid", "2px"]);
    });

    it("does not focus or click when disabled", async () => {
      const element = button("disabled");
      const clicks = countClicks(element);
      await userEvent.tab();
      expect(document.activeElement).not.toBe(element);
      await userEvent.click(element, { force: true });
      expect(clicks.value).toBe(0);
    });

    it("hides with the hidden attribute", () => {
      expect(getComputedStyle(button("hidden")).display).toBe("none");
    });

    it("styles from semantic tokens only", () => {
      expect(styles).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsl|oklch|--kx-primitive-/i);
    });

    it("has no axe violations in either theme", async () => {
      const markup = variants.flatMap((variant) => [
        ...sizes.map((size) => `<${tag} variant="${variant}" size="${size}">Save</${tag}>`),
        `<${tag} variant="${variant}" disabled>Save</${tag}>`,
      ]);
      await expectNoViolations(markup.join(""));
    });
  });
}
