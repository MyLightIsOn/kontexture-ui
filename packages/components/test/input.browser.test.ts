import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import "../src/button/define";
import "../src/input/define";
import type { KxInput } from "../src/input/input";
import { styles } from "../src/input/styles";
import { expectNoViolations } from "./a11y";

const mounted: Element[] = [];

async function mount(html: string) {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  mounted.push(container);
  const element = container.querySelector<KxInput>("kx-input, kx-input-later, kx-input-bare")!;
  await element.updateComplete;
  return { container, element };
}

const inner = (element: Element) => element.shadowRoot!.querySelector("input")!;
const data = (container: Element) => [...new FormData(container.querySelector("form")!)];
/** One task later, so a deferred implicit submission has happened. */
const settled = () => new Promise((resolve) => setTimeout(resolve));

afterEach(() => {
  for (const element of mounted.splice(0)) element.remove();
});

it("has defaults", async () => {
  const { element } = await mount("<kx-input></kx-input>");
  const { value, type, size, disabled, required, readOnly, placeholder } = element;
  expect([value, type, size]).toEqual(["", "text", "md"]);
  expect([disabled, required, readOnly, placeholder]).toEqual([false, false, false, ""]);
});

it("treats an unsupported type or size as the default", async () => {
  const { element } = await mount('<kx-input type="number" size="x"></kx-input>');
  expect([element.type, element.size, inner(element).type]).toEqual(["text", "md", "text"]);
});

it.each([
  ["sm", 28],
  ["md", 32],
  ["lg", 40],
])("is the right height at size %s, as soon as it is inserted", async (size, height) => {
  const { element } = await mount(`<kx-input size="${size}"></kx-input>`);
  expect(element.getBoundingClientRect().height).toBe(height);
});

it("passes its attributes to the inner input", async () => {
  const { element } = await mount(
    '<kx-input type="search" value="a" placeholder="Find" autocomplete="off" required readonly title="Tip"></kx-input>',
  );
  const input = inner(element);
  expect([input.type, input.value, input.placeholder]).toEqual(["search", "a", "Find"]);
  expect([input.autocomplete, input.required, input.readOnly, input.title]).toEqual([
    "off",
    true,
    true,
    "Tip",
  ]);
});

it("has the typed value, and says so with native events", async () => {
  const { container, element } = await mount("<form><kx-input name=q></kx-input></form>");
  const seen: string[] = [];
  for (const type of ["input", "change"]) {
    container.addEventListener(type, (event) => {
      seen.push(`${event.type} ${(event.target as KxInput).value}`);
    });
  }
  await userEvent.click(element);
  await userEvent.keyboard("ab");
  await userEvent.tab();
  expect(seen).toEqual(["input a", "input ab", "change ab"]);
  expect(element.value).toBe("ab");
  expect(data(container)).toEqual([["q", "ab"]]);
});

it("leaves the cursor where it is while typing", async () => {
  const { element } = await mount('<kx-input value="ac"></kx-input>');
  element.focus();
  inner(element).setSelectionRange(1, 1);
  await userEvent.keyboard("b1");
  expect(element.value).toBe("ab1c");
});

it("shows and submits a value set by a caller, without events", async () => {
  const { container, element } = await mount("<form><kx-input name=q></kx-input></form>");
  let events = 0;
  container.addEventListener("input", () => events++);
  container.addEventListener("change", () => events++);
  await userEvent.click(element);
  await userEvent.keyboard("typed");
  events = 0;
  element.value = "set";
  expect(data(container)).toEqual([["q", "set"]]);
  await element.updateComplete;
  expect(inner(element).value).toBe("set");
  expect(events).toBe(0);
});

it("holds a value the way a native input of that type would", async () => {
  const { container, element } = await mount(
    "<form><kx-input name=q type=email></kx-input></form>",
  );
  element.value = "  a@b.co\n";
  expect(element.value).toBe("a@b.co");
  expect(data(container)).toEqual([["q", "a@b.co"]]);
});

it("never writes what is typed, or set as a property, to the attribute", async () => {
  const { element } = await mount('<kx-input value="start"></kx-input>');
  await userEvent.fill(inner(element), "typed");
  expect([element.value, element.getAttribute("value")]).toEqual(["typed", "start"]);
  element.value = "set";
  expect([element.value, element.getAttribute("value")]).toEqual(["set", "start"]);
});

it.each([
  ["typed", async (element: KxInput) => userEvent.fill(inner(element), "mine")],
  ["set", async (element: KxInput) => void (element.value = "mine")],
])("follows the attribute until a value is %s", async (_, change) => {
  const { container, element } = await mount('<form><kx-input name="q"></kx-input></form>');
  element.setAttribute("value", "first");
  expect([element.value, data(container)]).toEqual(["first", [["q", "first"]]]);
  await element.updateComplete;
  expect(inner(element).value).toBe("first");
  await change(element);
  element.setAttribute("value", "second");
  await element.updateComplete;
  expect([element.value, inner(element).value]).toEqual(["mine", "mine"]);
  expect(data(container)).toEqual([["q", "mine"]]);
});

it("resets to the attribute as it is now, and follows it again", async () => {
  const { container, element } = await mount(
    '<form><kx-input name="q" value="start"></kx-input></form>',
  );
  element.value = "mine";
  element.setAttribute("value", "newer");
  container.querySelector("form")!.reset();
  expect([element.value, data(container)]).toEqual(["newer", [["q", "newer"]]]);
  await element.updateComplete;
  expect(inner(element).value).toBe("newer");
  element.setAttribute("value", "newest");
  expect(element.value).toBe("newest");
});

it("sets and reads the starting value as defaultValue, as a native input does", async () => {
  const { element } = await mount("<kx-input></kx-input>");
  element.defaultValue = "start";
  expect([element.getAttribute("value"), element.value]).toEqual(["start", "start"]);
  element.value = "mine";
  expect(element.defaultValue).toBe("start");
});

it("is emptied by null, and goes back to the attribute on undefined", async () => {
  const { element } = await mount('<kx-input value="start"></kx-input>');
  Object.assign(element, { value: null });
  expect(element.value).toBe("");
  Object.assign(element, { value: undefined });
  expect(element.value).toBe("start");
});

// A native clone keeps what was typed. There is no way for a custom element to join in.
it("gives a clone the starting value only", async () => {
  const { element } = await mount('<kx-input value="start"></kx-input>');
  element.value = "mine";
  expect((element.cloneNode(true) as Element).getAttribute("value")).toBe("start");
});

describe("password", () => {
  it("hides what is typed and keeps it out of the markup", async () => {
    const { container, element } = await mount(
      '<form><label for="p">Password</label><kx-input id="p" name="p" type="password"></kx-input></form>',
    );
    await userEvent.click(container.querySelector("label")!);
    await userEvent.keyboard("hunter2");
    await element.updateComplete;
    expect([element.type, inner(element).type]).toEqual(["password", "password"]);
    expect(element.value).toBe("hunter2");
    expect(data(container)).toEqual([["p", "hunter2"]]);
    expect(container.innerHTML + element.shadowRoot!.innerHTML).not.toContain("hunter2");
  });

  /** The second argument of `setFormValue` is what the browser may save and restore. */
  async function saved(type: string) {
    const tag = `kx-input-saved-${type}`;
    const states: unknown[] = [];
    const Base = customElements.get("kx-input")!;
    customElements.define(
      tag,
      class extends Base {
        attachInternals(): ElementInternals {
          const internals = super.attachInternals();
          const set = internals.setFormValue.bind(internals);
          internals.setFormValue = (value, state) => {
            states.push(state);
            set(value, state);
          };
          return internals;
        }
      },
    );
    const container = document.createElement("div");
    container.innerHTML = `<${tag} type="${type}"></${tag}>`;
    document.body.append(container);
    mounted.push(container);
    const element = container.firstElementChild as KxInput;
    element.value = "secret";
    return states.at(-1);
  }

  it("is not saved by the browser, as other types are", async () => {
    expect(await saved("password")).toBeNull();
    expect(await saved("text")).toBe("secret");
  });
});

it("keeps the spaces a native input keeps", async () => {
  const { element } = await mount('<kx-input type="url"></kx-input>');
  element.value = "\u3000a\u00a0 \t";
  const native = Object.assign(document.createElement("input"), { type: "url" });
  native.value = "\u3000a\u00a0 \t";
  expect(element.value).toBe(native.value);
});

it("takes back the value the browser saved", async () => {
  const { element } = await mount('<kx-input name="q"></kx-input>');
  element.formStateRestoreCallback("saved");
  expect(element.value).toBe("saved");
});

it("goes back to how it started when the form is reset", async () => {
  const { container, element } = await mount(
    '<form><kx-input name="q" value="start"></kx-input></form>',
  );
  await userEvent.fill(inner(element), "changed");
  container.querySelector("form")!.reset();
  await element.updateComplete;
  expect([element.value, inner(element).value]).toEqual(["start", "start"]);
});

it("keeps properties set before it is defined", async () => {
  const { container, element } = await mountLater();
  Object.assign(element, { value: "kept", name: "q", readOnly: true });
  const Base = customElements.get("kx-input")!;
  customElements.define("kx-input-later", class extends Base {});
  expect(data(container)).toEqual([["q", "kept"]]);
  expect(element.hasAttribute("readonly")).toBe(true);
});

async function mountLater() {
  const container = document.createElement("div");
  container.innerHTML = "<form><kx-input-later></kx-input-later></form>";
  document.body.append(container);
  mounted.push(container);
  return { container, element: container.querySelector("kx-input-later") as KxInput };
}

it.each([
  ["its own attribute", "<kx-input disabled name=q value=a></kx-input>"],
  ["a fieldset", "<fieldset disabled><kx-input name=q value=a></kx-input></fieldset>"],
])("is not focused or submitted while disabled by %s", async (_, html) => {
  const { container, element } = await mount(`<form>${html}</form>`);
  expect(inner(element).disabled).toBe(true);
  await userEvent.tab();
  expect(document.activeElement).not.toBe(element);
  expect(data(container)).toEqual([]);
});

it("is focused and named by a native label", async () => {
  const { container, element } = await mount(
    '<label for="n">Selector</label><kx-input id="n"></kx-input>',
  );
  await userEvent.click(container.querySelector("label")!);
  expect(document.activeElement).toBe(element);
  await expect.element(page.getByRole("textbox", { name: "Selector" })).toBeInTheDocument();
});

it("shows a focus ring", async () => {
  const { element } = await mount("<kx-input></kx-input>");
  await userEvent.tab();
  const style = getComputedStyle(inner(element));
  expect([style.outlineStyle, style.outlineWidth]).toEqual(["solid", "2px"]);
});

it("hides with the hidden attribute", async () => {
  const { element } = await mount("<kx-input hidden></kx-input>");
  expect(getComputedStyle(element).display).toBe("none");
});

it("holds back a form that requires it, until it has a value", async () => {
  const { container, element } = await mount("<form><kx-input name=q required></kx-input></form>");
  const form = container.querySelector("form")!;
  expect(form.checkValidity()).toBe(false);
  element.value = "a";
  expect(form.checkValidity()).toBe(true);
  element.value = "";
  expect(form.checkValidity()).toBe(false);
  element.required = false;
  expect(form.checkValidity()).toBe(true);
});

it("checks the format of its type", async () => {
  const { container, element } = await mount("<form><kx-input type=email></kx-input></form>");
  await userEvent.fill(inner(element), "nope");
  expect(container.querySelector("form")!.checkValidity()).toBe(false);
});

describe("Enter", () => {
  async function inForm(rest = "", attributes = "") {
    const { container, element } = await mount(
      `<form><kx-input name="q" ${attributes}></kx-input>${rest}</form>`,
    );
    const submitters: (string | null)[] = [];
    container.querySelector("form")!.addEventListener("submit", (event) => {
      event.preventDefault();
      submitters.push(event.submitter?.textContent ?? null);
    });
    async function enter() {
      element.focus();
      await userEvent.keyboard("{Enter}");
      await settled();
    }
    return { container, element, submitters, enter };
  }

  it("submits a form whose only field it is", async () => {
    const { submitters, enter } = await inForm();
    await enter();
    expect(submitters).toEqual([null]);
  });

  it.each(["<input />", "<kx-input></kx-input>"])(
    "does not submit past another field, %s, with no submit button",
    async (other) => {
      const { submitters, enter } = await inForm(other);
      await enter();
      expect(submitters).toEqual([]);
    },
  );

  it("presses the form's first submit button", async () => {
    const { submitters, enter } = await inForm(
      "<input /><button type=button>No</button><button>Go</button><button>Later</button>",
    );
    await enter();
    expect(submitters).toEqual(["Go"]);
  });

  it("presses a kx-button that submits", async () => {
    const { submitters, enter } = await inForm("<input /><kx-button type=submit>Go</kx-button>");
    await enter();
    await settled();
    expect(submitters).toEqual([null]);
  });

  it("does nothing when that button is disabled", async () => {
    const { submitters, enter } = await inForm("<button disabled>Go</button>");
    await enter();
    expect(submitters).toEqual([]);
  });

  // Safari ends the composition before the Enter that confirms it, and only keyCode says so.
  it.each([{ isComposing: true }, { keyCode: 229 }])(
    "is left alone while it confirms composed text, %o",
    async (init) => {
      const { element, submitters } = await inForm();
      const options = { key: "Enter", bubbles: true, composed: true, ...init };
      inner(element).dispatchEvent(new KeyboardEvent("keydown", options));
      await settled();
      expect(submitters).toEqual([]);
    },
  );

  it("can be cancelled", async () => {
    const { container, submitters, enter } = await inForm();
    container.addEventListener("keydown", (event) => event.preventDefault());
    await enter();
    expect(submitters).toEqual([]);
  });

  it("leaves validation to the form", async () => {
    const { submitters, enter } = await inForm("", "required");
    await enter();
    expect(submitters).toEqual([]);
  });
});

it("still takes input where attachInternals throws", async () => {
  const Base = customElements.get("kx-input")!;
  customElements.define(
    "kx-input-bare",
    class extends Base {
      attachInternals(): ElementInternals {
        throw new Error("not supported");
      }
    },
  );
  const { element } = await mount('<kx-input-bare aria-label="Bare" required></kx-input-bare>');
  await userEvent.fill(inner(element), "abc");
  element.focus();
  await userEvent.keyboard("{Enter}");
  expect(element.value).toBe("abc");
});

it("styles from semantic tokens only", () => {
  expect(styles.cssText).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsl|oklch|--kx-primitive-/i);
});

it("has no axe violations in either theme", async () => {
  await expectNoViolations(
    ["sm", "md", "lg"]
      .map((size) => `<kx-input size="${size}" aria-label="${size}" value="Value"></kx-input>`)
      .join("") +
      '<label for="a">Placeholder</label><kx-input id="a" placeholder="Hint"></kx-input>' +
      '<kx-input aria-label="Disabled" disabled value="Off"></kx-input>' +
      '<kx-input aria-label="Read only" readonly value="Fixed"></kx-input>' +
      '<kx-input aria-label="Password" type="password" value="secret"></kx-input>',
  );
});
