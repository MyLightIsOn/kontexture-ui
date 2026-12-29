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

    /** One task later, so a submit or reset that the button defers has happened. */
    const settled = () => new Promise((resolve) => setTimeout(resolve));

    function inForm(attributes = "", fields = "") {
      const form = mount<HTMLFormElement>(
        `<form>${fields}<${tag} ${attributes}>Send</${tag}></form>`,
      );
      return { form, element: form.querySelector<KxButton>(tag)!, submits: countSubmits(form) };
    }

    function countSubmits(form: HTMLFormElement) {
      const count = { value: 0 };
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        count.value++;
      });
      return count;
    }

    it("submits its form on click, Enter and Space", async () => {
      const { element, submits } = inForm('type="submit"');
      await userEvent.click(element);
      await settled();
      await userEvent.keyboard("{Enter}");
      await settled();
      await userEvent.keyboard(" ");
      await settled();
      expect(submits.value).toBe(3);
    });

    it("leaves validation to the form", async () => {
      const { element, submits } = inForm('type="submit"', "<input required />");
      await userEvent.click(element);
      await settled();
      expect(submits.value).toBe(0);
    });

    it("resets its form", async () => {
      const { form, element } = inForm('type="reset"', '<input value="before" />');
      const input = form.querySelector("input")!;
      input.value = "after";
      await userEvent.click(element);
      await settled();
      expect(input.value).toBe("before");
    });

    it("does not submit without a type", async () => {
      const { element, submits } = inForm();
      await userEvent.click(element);
      await settled();
      expect(submits.value).toBe(0);
    });

    it("submits the form named by its form attribute", async () => {
      const root = mount<HTMLElement>(
        `<div><form id="far"></form><${tag} type="submit" form="far">Send</${tag}></div>`,
      );
      const submits = countSubmits(root.querySelector("form")!);
      await userEvent.click(root.querySelector(tag)!);
      await settled();
      expect(submits.value).toBe(1);
    });

    it("lets a listener on an ancestor cancel the submit", async () => {
      const { form, element, submits } = inForm('type="submit"');
      form.parentElement!.addEventListener("click", (event) => event.preventDefault());
      await userEvent.click(element);
      await settled();
      expect(submits.value).toBe(0);
    });

    it("follows a disabled fieldset", () => {
      const fieldset = mount<HTMLFieldSetElement>(
        `<fieldset disabled><${tag}>Save</${tag}></fieldset>`,
      );
      const element = fieldset.querySelector<KxButton>(tag)!;
      expect(inner(element).disabled).toBe(true);
      expect(element.disabled).toBe(false);
      fieldset.disabled = false;
      expect(inner(element).disabled).toBe(false);
    });

    it("ignores click() while disabled", async () => {
      const { element, submits } = inForm('type="submit" disabled');
      const clicks = countClicks(element);
      element.click();
      await settled();
      expect([clicks.value, submits.value]).toEqual([0, 0]);
    });

    it("takes its name from an outside label", async () => {
      mount(`<div><label for="named">Delete row</label><${tag} id="named">x</${tag}></div>`);
      await expect.element(page.getByRole("button", { name: "Delete row" })).toBeInTheDocument();
    });

    it("prefers aria-label to an outside label", () => {
      const root = mount<HTMLElement>(
        `<div><label for="both">Delete row</label><${tag} id="both" aria-label="Remove">x</${tag}></div>`,
      );
      expect(inner(root.querySelector(tag)!).ariaLabel).toBe("Remove");
    });

    const named = (name: string) => page.getByRole("button", { name, exact: true });

    it("is named by title only when it has nothing else", async () => {
      button('title="Close panel"', "");
      await expect.element(named("Close panel")).toBeInTheDocument();
      button('title="Tip"', "Save");
      await expect.element(named("Save")).toBeInTheDocument();
    });

    it("is named by aria-labelledby, over aria-label and an outside label", async () => {
      mount(
        `<div><span id="t1">Delete</span><span id="t2">row 3</span><label for="lb">Label</label>` +
          `<${tag} id="lb" aria-labelledby="t1 t2" aria-label="Remove">x</${tag}></div>`,
      );
      await expect.element(named("Delete row 3")).toBeInTheDocument();
    });

    it("picks up a label that appears just after it", async () => {
      const element = button('id="late"', "x");
      element.insertAdjacentHTML("beforebegin", '<label for="late">Late name</label>');
      await expect.poll(() => inner(element).ariaLabel).toBe("Late name");
    });

    it("follows changes to its label, and its removal, without focus", async () => {
      const root = mount<HTMLElement>(
        `<div><label for="live">Before</label><${tag} id="live">x</${tag}></div>`,
      );
      const label = root.querySelector("label")!;
      const element = root.querySelector(tag)!;
      label.firstChild!.textContent = "After";
      await expect.poll(() => inner(element).ariaLabel).toBe("After");
      label.remove();
      await expect.poll(() => inner(element).ariaLabel).toBeNull();
    });

    it("reads a label added much later when it takes focus", async () => {
      const element = button('id="later"', "x");
      await settled();
      element.insertAdjacentHTML("beforebegin", '<label for="later">Much later</label>');
      await settled();
      expect(inner(element).ariaLabel).toBeNull();
      await userEvent.tab();
      expect(inner(element).ariaLabel).toBe("Much later");
    });

    it("fills a layout that stretches it", () => {
      const root = mount<HTMLElement>(
        `<div style="display: flex; height: 80px; width: 300px">` +
          `<${tag} style="flex: 1">Save</${tag}></div>`,
      );
      const box = inner(root.querySelector(tag)!).getBoundingClientRect();
      expect([box.width, box.height]).toEqual([300, 80]);
    });

    it("removes the attribute when a property is set to undefined", () => {
      const element = button('variant="danger" size="lg" type="submit"');
      Object.assign(element, { variant: undefined, size: undefined, type: undefined });
      for (const name of ["variant", "size", "type"]) {
        expect(element.hasAttribute(name)).toBe(false);
      }
    });

    it("still clicks where attachInternals throws", async () => {
      const bare = `${tag}-bare`;
      const Base = customElements.get(tag)!;
      customElements.define(
        bare,
        class extends Base {
          attachInternals(): ElementInternals {
            throw new Error("not supported");
          }
        },
      );
      const form = mount<HTMLFormElement>(`<form><${bare} type="submit">Send</${bare}></form>`);
      const element = form.querySelector(bare)!;
      const submits = countSubmits(form);
      const clicks = countClicks(element);
      await userEvent.click(element);
      await settled();
      expect([clicks.value, submits.value]).toEqual([1, 0]);
    });

    /** A token's colour as the browser computes it. */
    function token(name: string) {
      const probe = mount<HTMLElement>(`<i style="color: var(--kx-color-action-${name})"></i>`);
      return getComputedStyle(probe).color;
    }

    it.each(variants)("has the %s colours at rest, hovered and pressed", async (variant) => {
      const root = mount<HTMLElement>(
        `<div><${tag} variant="${variant}">Save</${tag}><p style="margin-top: 100px">Away</p></div>`,
      );
      const element = root.querySelector(tag)!;
      const background = () => getComputedStyle(inner(element)).backgroundColor;
      const expected = (state: string) => token(`${variant}-background-${state}`);

      await userEvent.hover(root.querySelector("p")!);
      await expect.poll(background).toBe(expected("default"));
      expect(getComputedStyle(inner(element)).color).toBe(token(`${variant}-foreground-default`));
      await userEvent.hover(element);
      await expect.poll(background).toBe(expected("hover"));
      await userEvent.unhover(element);
      await userEvent.hover(root.querySelector("p")!);
      inner(element).focus();
      await userEvent.keyboard("[Space>]");
      await expect.poll(background).toBe(expected("pressed"));
      await userEvent.keyboard("[/Space]");
    });

    it.each(variants)("has the %s disabled colours", (variant) => {
      const style = getComputedStyle(inner(button(`variant="${variant}" disabled`)));
      expect(style.backgroundColor).toBe(token(`${variant}-background-disabled`));
      expect(style.color).toBe(token(`${variant}-foreground-disabled`));
    });

    it("looks like the default with an unknown variant", () => {
      const style = getComputedStyle(inner(button('variant="x"')));
      expect(style.backgroundColor).toBe(token("secondary-background-default"));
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
