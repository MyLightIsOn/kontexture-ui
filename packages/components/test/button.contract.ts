import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { KxButton } from "../src/button/button";
import type { KxButton as VanillaButton } from "../src/button-vanilla/button";
import { expectNoViolations } from "./a11y";

// The two builds are meant to share one public interface. Each must be assignable to the other, so
// typecheck fails if they drift.
type Members = "variant" | "size" | "type" | "disabled";
export const sameInterface = (
  lit: Pick<KxButton, Members>,
  vanilla: Pick<VanillaButton, Members>,
): [Pick<KxButton, Members>, Pick<VanillaButton, Members>] => [vanilla, lit];

const variants = ["primary", "secondary", "danger"] as const;
const sizes = ["sm", "md", "lg"] as const;
const heights = { sm: 28, md: 32, lg: 40 };

/**
 * What a user or caller can observe about Button. It takes the tag name, so another build of the
 * same component can run the same tests. A build may render a moment after a change, so the tests
 * wait for `updateComplete` where there is one.
 */
export function describeButton(tag: string, styles: string) {
  const mounted: Element[] = [];

  /** Resolves once the element and everything in it has rendered. */
  async function rendered(element: Element) {
    await Promise.all(
      [element, ...element.querySelectorAll("*")].map(
        (each) => (each as { updateComplete?: Promise<unknown> }).updateComplete,
      ),
    );
  }

  async function mount<T extends Element = KxButton>(html: string): Promise<T> {
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    mounted.push(container);
    await rendered(container);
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

    it("has defaults", async () => {
      const element = await button();
      expect([element.variant, element.size, element.type, element.disabled]).toEqual([
        "secondary",
        "md",
        "button",
        false,
      ]);
      expect(inner(element).type).toBe("button");
    });

    it("treats unknown values as the defaults", async () => {
      const element = await button('variant="x" size="x" type="x"');
      expect([element.variant, element.size, element.type]).toEqual(["secondary", "md", "button"]);
      expect(height(element)).toBe(32);
    });

    it.each(sizes)("is the right height at size %s", async (size) => {
      expect(height(await button(`size="${size}"`))).toBe(heights[size]);
    });

    it("is md height with no size", async () => {
      expect(height(await button())).toBe(32);
    });

    it("is at least the minimum target wide", async () => {
      const element = await button('aria-label="Go"', "");
      expect(element.getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
    });

    it("reflects properties to attributes", async () => {
      const element = await button();
      element.variant = "danger";
      element.size = "lg";
      element.type = "submit";
      element.disabled = true;
      await rendered(element);
      expect(element.getAttribute("variant")).toBe("danger");
      expect(element.getAttribute("size")).toBe("lg");
      expect(element.getAttribute("type")).toBe("submit");
      expect(element.hasAttribute("disabled")).toBe(true);
      element.disabled = false;
      await rendered(element);
      expect(element.hasAttribute("disabled")).toBe(false);
    });

    it("keeps a property set before the element is defined", async () => {
      const later = `${tag}-later`;
      const element = await mount<KxButton>(`<${later}></${later}>`);
      element.variant = "danger";
      const Base = customElements.get(tag)!;
      customElements.define(later, class extends Base {});
      await rendered(element);
      expect(element.variant).toBe("danger");
      expect(element.getAttribute("variant")).toBe("danger");
    });

    it("takes its name from its content", async () => {
      await button();
      await expect.element(page.getByRole("button", { name: "Save" })).toBeInTheDocument();
    });

    it("passes aria-label to the inner button", async () => {
      const element = await button('aria-label="Save draft"');
      expect(inner(element).ariaLabel).toBe("Save draft");
      element.setAttribute("aria-label", "Save all");
      await rendered(element);
      expect(inner(element).ariaLabel).toBe("Save all");
      element.removeAttribute("aria-label");
      await rendered(element);
      expect(inner(element).ariaLabel).toBeNull();
    });

    it("clicks on Enter and Space", async () => {
      const clicks = countClicks(await button());
      await userEvent.tab();
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard(" ");
      expect(clicks.value).toBe(2);
    });

    it("shows a focus ring from the keyboard", async () => {
      const element = await button();
      await userEvent.tab();
      expect(document.activeElement).toBe(element);
      const style = getComputedStyle(inner(element));
      expect([style.outlineStyle, style.outlineWidth]).toEqual(["solid", "2px"]);
    });

    it("does not focus or click when disabled", async () => {
      const element = await button("disabled");
      const clicks = countClicks(element);
      await userEvent.tab();
      expect(document.activeElement).not.toBe(element);
      await userEvent.click(element, { force: true });
      expect(clicks.value).toBe(0);
    });

    it("hides with the hidden attribute", async () => {
      expect(getComputedStyle(await button("hidden")).display).toBe("none");
    });

    it("styles from semantic tokens only", async () => {
      expect(styles).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsl|oklch|--kx-primitive-/i);
    });

    /** One task later, so a submit or reset that the button defers has happened. */
    const settled = () => new Promise((resolve) => setTimeout(resolve));

    async function inForm(attributes = "", fields = "") {
      const form = await mount<HTMLFormElement>(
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
      const { element, submits } = await inForm('type="submit"');
      await userEvent.click(element);
      await settled();
      await userEvent.keyboard("{Enter}");
      await settled();
      await userEvent.keyboard(" ");
      await settled();
      expect(submits.value).toBe(3);
    });

    it("leaves validation to the form", async () => {
      const { element, submits } = await inForm('type="submit"', "<input required />");
      await userEvent.click(element);
      await settled();
      expect(submits.value).toBe(0);
    });

    it("resets its form", async () => {
      const { form, element } = await inForm('type="reset"', '<input value="before" />');
      const input = form.querySelector("input")!;
      input.value = "after";
      await userEvent.click(element);
      await settled();
      expect(input.value).toBe("before");
    });

    it("does not submit without a type", async () => {
      const { element, submits } = await inForm();
      await userEvent.click(element);
      await settled();
      expect(submits.value).toBe(0);
    });

    it("submits the form named by its form attribute", async () => {
      const root = await mount<HTMLElement>(
        `<div><form id="far"></form><${tag} type="submit" form="far">Send</${tag}></div>`,
      );
      const submits = countSubmits(root.querySelector("form")!);
      await userEvent.click(root.querySelector(tag)!);
      await settled();
      expect(submits.value).toBe(1);
    });

    it("lets a listener on an ancestor cancel the submit", async () => {
      const { form, element, submits } = await inForm('type="submit"');
      form.parentElement!.addEventListener("click", (event) => event.preventDefault());
      await userEvent.click(element);
      await settled();
      expect(submits.value).toBe(0);
    });

    it("follows a disabled fieldset", async () => {
      const fieldset = await mount<HTMLFieldSetElement>(
        `<fieldset disabled><${tag}>Save</${tag}></fieldset>`,
      );
      const element = fieldset.querySelector<KxButton>(tag)!;
      expect(inner(element).disabled).toBe(true);
      expect(element.disabled).toBe(false);
      fieldset.disabled = false;
      await rendered(element);
      expect(inner(element).disabled).toBe(false);
    });

    it("ignores click() while disabled", async () => {
      const { element, submits } = await inForm('type="submit" disabled');
      const clicks = countClicks(element);
      element.click();
      await settled();
      expect([clicks.value, submits.value]).toEqual([0, 0]);
    });

    it("takes its name from an outside label", async () => {
      await mount(`<div><label for="named">Delete row</label><${tag} id="named">x</${tag}></div>`);
      await expect.element(page.getByRole("button", { name: "Delete row" })).toBeInTheDocument();
    });

    it("prefers aria-label to an outside label", async () => {
      const root = await mount<HTMLElement>(
        `<div><label for="both">Delete row</label><${tag} id="both" aria-label="Remove">x</${tag}></div>`,
      );
      expect(inner(root.querySelector(tag)!).ariaLabel).toBe("Remove");
    });

    const named = (name: string) => page.getByRole("button", { name, exact: true });

    it("is named by title only when it has nothing else", async () => {
      await button('title="Close panel"', "");
      await expect.element(named("Close panel")).toBeInTheDocument();
      await button('title="Tip"', "Save");
      await expect.element(named("Save")).toBeInTheDocument();
    });

    it("is named by aria-labelledby, over aria-label and an outside label", async () => {
      await mount(
        `<div><span id="t1">Delete</span><span id="t2">row 3</span><label for="lb">Label</label>` +
          `<${tag} id="lb" aria-labelledby="t1 t2" aria-label="Remove">x</${tag}></div>`,
      );
      await expect.element(named("Delete row 3")).toBeInTheDocument();
    });

    it("picks up a label that appears just after it", async () => {
      const element = await button('id="late"', "x");
      element.insertAdjacentHTML("beforebegin", '<label for="late">Late name</label>');
      await expect.poll(() => inner(element).ariaLabel).toBe("Late name");
    });

    it("follows changes to its label, and its removal, without focus", async () => {
      const root = await mount<HTMLElement>(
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
      const element = await button('id="later"', "x");
      await settled();
      element.insertAdjacentHTML("beforebegin", '<label for="later">Much later</label>');
      await settled();
      expect(inner(element).ariaLabel).toBeNull();
      await userEvent.tab();
      await rendered(element);
      expect(inner(element).ariaLabel).toBe("Much later");
    });

    it("fills a layout that stretches it", async () => {
      const root = await mount<HTMLElement>(
        `<div style="display: flex; height: 80px; width: 300px">` +
          `<${tag} style="flex: 1">Save</${tag}></div>`,
      );
      const box = inner(root.querySelector(tag)!).getBoundingClientRect();
      expect([box.width, box.height]).toEqual([300, 80]);
    });

    it("removes the attribute when a property is set to undefined", async () => {
      const element = await button('variant="danger" size="lg" type="submit"');
      Object.assign(element, { variant: undefined, size: undefined, type: undefined });
      await rendered(element);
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
      const form = await mount<HTMLFormElement>(
        `<form><${bare} type="submit">Send</${bare}></form>`,
      );
      const element = form.querySelector(bare)!;
      const submits = countSubmits(form);
      const clicks = countClicks(element);
      await userEvent.click(element);
      await settled();
      expect([clicks.value, submits.value]).toEqual([1, 0]);
    });

    it("keeps its name, state and size when moved", async () => {
      const root = await mount<HTMLElement>(
        `<div><label for="moved">Delete row</label><${tag} id="moved" size="lg" disabled>x</${tag}><p></p></div>`,
      );
      const element = root.querySelector<KxButton>(tag)!;
      root.querySelector("p")!.append(element);
      await rendered(element);
      expect(inner(element).ariaLabel).toBe("Delete row");
      expect(inner(element).disabled).toBe(true);
      expect(height(element)).toBe(40);
    });

    it("ignores click() in the same tick it is disabled", async () => {
      const element = await button();
      const clicks = countClicks(element);
      element.disabled = true;
      element.click();
      expect(clicks.value).toBe(0);
    });

    it("works again when the disabled property is cleared", async () => {
      const { element, submits } = await inForm('type="submit" disabled');
      element.disabled = false;
      await rendered(element);
      expect(inner(element).disabled).toBe(false);
      await userEvent.click(element);
      await settled();
      expect(submits.value).toBe(1);
    });

    it("clicks in the same tick it is enabled", async () => {
      const element = await button("disabled");
      const clicks = countClicks(element);
      element.disabled = false;
      element.click();
      expect(clicks.value).toBe(1);
    });

    it("ends enabled when disabled and then un-marked at once", async () => {
      const element = await button();
      element.disabled = true;
      element.removeAttribute("disabled");
      await rendered(element);
      expect(inner(element).disabled).toBe(false);
    });

    it("takes focus() straight after it is inserted", async () => {
      const root = await mount<HTMLElement>("<div></div>");
      const element = document.createElement(tag);
      element.textContent = "Save";
      root.append(element);
      element.focus();
      expect(document.activeElement).toBe(element);
    });

    it("takes focus() straight after it is enabled", async () => {
      const element = await button("disabled");
      element.removeAttribute("disabled");
      element.focus();
      expect(document.activeElement).toBe(element);
    });

    it("applies a property set before definition as soon as it is defined", async () => {
      const early = `${tag}-early`;
      const element = await mount<KxButton>(`<${early}>Save</${early}>`);
      element.variant = "danger";
      element.disabled = true;
      const clicks = countClicks(element);
      const Base = customElements.get(tag)!;
      customElements.define(early, class extends Base {});
      element.click();
      expect([element.variant, element.disabled, clicks.value]).toEqual(["danger", true, 0]);
      expect(inner(element).disabled).toBe(true);
    });

    it("has its size as soon as it is inserted", async () => {
      const root = await mount<HTMLElement>("<div></div>");
      const element = document.createElement(tag);
      element.textContent = "Save";
      root.append(element);
      expect(height(element)).toBe(32);
    });

    it("goes back to the default when an attribute is removed", async () => {
      const element = await button('variant="danger" size="lg" type="submit" disabled');
      for (const name of ["variant", "size", "type", "disabled"]) element.removeAttribute(name);
      await rendered(element);
      expect([element.variant, element.size, element.type, element.disabled]).toEqual([
        "secondary",
        "md",
        "button",
        false,
      ]);
      expect(height(element)).toBe(32);
      expect(inner(element).disabled).toBe(false);
    });

    it("works after being removed and put back", async () => {
      const root = await mount<HTMLElement>(
        `<div><label for="back">Delete row</label><${tag} id="back" variant="danger">x</${tag}></div>`,
      );
      const element = root.querySelector<KxButton>(tag)!;
      // Let the delayed refresh from the first connect run, so it cannot stand in for this one.
      await settled();
      element.remove();
      root.append(element);
      // Label changes are followed again, before anything else causes a render.
      root.querySelector("label")!.textContent = "Remove row";
      await expect.poll(() => inner(element).ariaLabel).toBe("Remove row");
      element.size = "lg";
      await rendered(element);
      const clicks = countClicks(element);
      await userEvent.click(element);
      expect(clicks.value).toBe(1);
      expect(height(element)).toBe(40);
    });

    it("applies several properties set together", async () => {
      const element = await button();
      Object.assign(element, { variant: "primary", size: "sm", type: "reset", disabled: true });
      await rendered(element);
      expect(height(element)).toBe(28);
      expect(inner(element).disabled).toBe(true);
      expect(getComputedStyle(inner(element)).backgroundColor).toBe(
        await token("primary-background-disabled"),
      );
      expect(element.getAttribute("type")).toBe("reset");
    });

    it("writes attributes at once, so a clone of a new element keeps them", () => {
      const element = document.createElement(tag) as KxButton;
      Object.assign(element, { variant: "danger", size: "lg", type: "submit" });
      const copy = element.cloneNode(true) as Element;
      for (const [name, value] of Object.entries({
        variant: "danger",
        size: "lg",
        type: "submit",
      })) {
        expect(copy.getAttribute(name)).toBe(value);
      }
    });

    /** A token's colour as the browser computes it. */
    async function token(name: string) {
      const probe = await mount<HTMLElement>(
        `<i style="color: var(--kx-color-action-${name})"></i>`,
      );
      return getComputedStyle(probe).color;
    }

    it.each(variants)("has the %s colours at rest, hovered and pressed", async (variant) => {
      const root = await mount<HTMLElement>(
        `<div><${tag} variant="${variant}">Save</${tag}><p style="margin-top: 100px">Away</p></div>`,
      );
      const element = root.querySelector(tag)!;
      const background = () => getComputedStyle(inner(element)).backgroundColor;
      const expected = (state: string) => token(`${variant}-background-${state}`);

      await userEvent.hover(root.querySelector("p")!);
      await expect.poll(background).toBe(await expected("default"));
      expect(getComputedStyle(inner(element)).color).toBe(
        await token(`${variant}-foreground-default`),
      );
      await userEvent.hover(element);
      await expect.poll(background).toBe(await expected("hover"));
      await userEvent.unhover(element);
      await userEvent.hover(root.querySelector("p")!);
      inner(element).focus();
      await userEvent.keyboard("[Space>]");
      await expect.poll(background).toBe(await expected("pressed"));
      await userEvent.keyboard("[/Space]");
    });

    it.each(variants)("has the %s disabled colours", async (variant) => {
      const style = getComputedStyle(inner(await button(`variant="${variant}" disabled`)));
      expect(style.backgroundColor).toBe(await token(`${variant}-background-disabled`));
      expect(style.color).toBe(await token(`${variant}-foreground-disabled`));
    });

    it("looks like the default with an unknown variant", async () => {
      const style = getComputedStyle(inner(await button('variant="x"')));
      expect(style.backgroundColor).toBe(await token("secondary-background-default"));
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
