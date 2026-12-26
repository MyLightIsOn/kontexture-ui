/* global document */
import assert from "node:assert/strict";
import { axNode, deepActive, open, styleOf } from "./helpers.js";

const outline = (locator) => styleOf(locator, ["outline-style", "outline-width"]);

async function fieldKeepsItsReferences(context, page, origin, path) {
  await open(page, origin, path);
  const input = page.locator("kx-field input");
  const [field] = await axNode(context, page, "textbox");
  assert.deepEqual(field, { name: "Selector", description: "Enter a selector" }, path);
  assert.equal(await input.getAttribute("aria-invalid"), "true", path);

  await input.click();
  await page.keyboard.type("a");
  await page.locator("kx-field input:not([aria-invalid])").waitFor({ timeout: 2000 });
  assert.equal(await input.getAttribute("aria-describedby"), null, path);
  assert.equal(await page.locator("kx-field p").count(), 0, path);
  const [cleared] = await axNode(context, page, "textbox");
  assert.equal(cleared.description, "", path);
}

async function focusOrder(page, origin, path) {
  await open(page, origin, path);
  const trigger = page.getByRole("button", { name: "Actions" });
  const ring = async (locator, label) => {
    const style = await outline(locator);
    if (path === "/") {
      assert.deepEqual(style, { "outline-style": "solid", "outline-width": "2px" }, label);
    } else assert.equal(style["outline-style"], "solid", label);
  };

  await trigger.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await ring(trigger, `${path}: trigger`);
  for (const [active, locator] of [
    ["input#control", page.locator("kx-field input")],
    ["input", page.locator("kx-text-input input")],
    ["button", page.getByRole("button", { name: "Submit" })],
  ]) {
    await page.keyboard.press("Tab");
    assert.equal(await deepActive(page), active, path);
    await ring(locator, `${path}: ${active}`);
  }
}

// A native label and a native form, around a form-associated custom element.
async function nativeLabel(context, page, origin, path) {
  await open(page, origin, path);
  const element = page.locator("kx-text-input");
  const before = await deepActive(page);
  await page.getByText("Native label").click();
  const afterClick = await deepActive(page);
  const name = (await axNode(context, page, "textbox"))[1].name;

  await element.locator("input").click();
  await page.keyboard.type("abc");
  await page.getByRole("button", { name: "Submit" }).click();
  return {
    associated: await element.getAttribute("data-kx-form-associated"),
    labelFocuses: afterClick === "input" && before !== "input",
    name,
    formData: await page.locator("form").getAttribute("data-kx-formdata"),
  };
}

async function keysReachThePage(page, origin) {
  await open(page, origin, "/");
  await page.evaluate(() => {
    document.addEventListener("keydown", () => {
      const { dataset } = document.body;
      dataset.keys = String(Number(dataset.keys ?? 0) + 1);
    });
  });
  await page.locator("kx-field input").click();
  await page.keyboard.type("abc");
  assert.equal(await page.locator("body").getAttribute("data-keys"), "3", "typing");

  // Menu keys cross the shadow boundary too.
  await page.getByRole("button", { name: "Actions" }).focus();
  await page.keyboard.press("Enter");
  await page.locator("kx-menu [role=menuitem]:focus").waitFor({ timeout: 2000 });
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("body").getAttribute("data-keys"), "6", "menu keys");
}

export async function run({ context, page, errors, origin }) {
  for (const path of ["/", "/plain"]) {
    await fieldKeepsItsReferences(context, page, origin, path);
    await focusOrder(page, origin, path);
  }
  assert.deepEqual(await nativeLabel(context, page, origin, "/plain"), {
    associated: "true",
    labelFocuses: true,
    name: "Native label",
    formData: '[["spike","abc"]]',
  });
  assert.deepEqual(await nativeLabel(context, page, origin, "/"), {
    associated: "false",
    labelFocuses: false,
    name: "",
    formData: "[]",
  });
  await keysReachThePage(page, origin);
  assert.deepEqual(errors, []);
}
