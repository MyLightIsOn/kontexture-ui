/* global document, innerHeight */
import assert from "node:assert/strict";
import { HOST, deepActive, leakProps, open, styleOf } from "./helpers.js";

const background = async (locator) =>
  (await styleOf(locator, ["background-color"]))["background-color"];

async function behaves(page, origin, path) {
  const host = await open(page, origin, path);
  const trigger = page.getByRole("button", { name: "Actions" });
  const menu = page.getByRole("menu");
  const focused = () =>
    page.evaluate(() => {
      let element = document.activeElement;
      while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
      return element.textContent.trim();
    });
  const openMenu = async () => {
    await trigger.focus();
    await page.keyboard.press("Enter");
    await menu.waitFor({ state: "visible", timeout: 2000 });
    // Opening is finished once focus has moved into the menu.
    await page.locator("kx-menu [role=menuitem]:focus").waitFor({ timeout: 2000 });
  };
  const closed = () => menu.waitFor({ state: "hidden", timeout: 2000 });

  // The attribute follows the popover's toggle event, so wait for it.
  const expanded = (value) =>
    page.locator(`kx-menu button[aria-expanded="${value}"]`).waitFor({ timeout: 2000 });

  await openMenu();
  await expanded(true);
  for (const [key, item] of [
    [null, "Inspect"],
    ["ArrowDown", "Copy"],
    ["ArrowUp", "Inspect"],
    ["ArrowUp", "Dismiss"],
    ["ArrowDown", "Inspect"],
    ["End", "Dismiss"],
    ["Home", "Inspect"],
  ]) {
    if (key) await page.keyboard.press(key);
    assert.equal(await focused(), item, `${path}: after ${key ?? "opening"}`);
  }

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await closed();
  assert.equal(await host.getAttribute("data-kx-selected"), "copy", path);
  assert.equal(await focused(), "Actions", `${path}: focus after choosing`);
  await expanded(false);

  await openMenu();
  await page.keyboard.press("Escape");
  await closed();
  assert.equal(await focused(), "Actions", `${path}: focus after Escape`);

  await openMenu();
  await page.mouse.click(5, 5);
  await closed();

  await openMenu();
  await page.keyboard.press("Tab");
  await closed();
  assert.equal(await deepActive(page), "input#control", `${path}: focus after Tab`);
}

async function keepsStyles(page, origin) {
  const surface = () => page.getByRole("menu");
  const styles = [];
  const colors = [];
  for (const path of ["/neutral", "/"]) {
    await open(page, origin, path);
    await page.getByRole("button", { name: "Actions" }).click();
    colors.push(await background(surface()));
    styles.push([
      await styleOf(surface(), leakProps),
      await styleOf(page.getByRole("menuitem").first(), leakProps),
    ]);
  }
  assert.deepEqual(styles[1], styles[0], "page styles leaked into the open menu");
  assert.deepEqual(colors, ["rgb(255, 255, 255)", "rgb(255, 255, 255)"]);
  await page.locator(HOST).evaluate((element) => element.setAttribute("data-kx-theme", "dark"));
  assert.notEqual(await background(surface()), colors[1], "the open menu ignored the theme");
}

async function placement(page, origin) {
  await open(page, origin, "/");
  const trigger = page.getByRole("button", { name: "Actions" });
  const menu = page.getByRole("menu");

  // Size the viewport so the page's overlay starts 50px under the trigger.
  const resize = async (gap) => {
    const bottom = await trigger.evaluate((button) => button.getBoundingClientRect().bottom);
    await page.setViewportSize({ width: 1280, height: Math.ceil(bottom + gap) });
  };
  const placed = () => page.locator("kx-menu [role=menuitem]:focus").waitFor({ timeout: 2000 });
  const overlayHeight = (await page.locator(".overlay").boundingBox()).height;
  await resize(50 + overlayHeight);
  await trigger.click();
  await placed();
  const point = await menu.evaluate((surface) => {
    const a = surface.getBoundingClientRect();
    const b = surface.ownerDocument.querySelector(".overlay").getBoundingClientRect();
    const top = Math.max(a.top, b.top);
    const bottom = Math.min(a.bottom, b.bottom);
    return bottom > top ? { x: a.left + 5, y: (top + bottom) / 2 } : null;
  });
  if (point) {
    const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y).localName, point);
    assert.equal(hit, HOST, "the page overlay covers the menu");
  }
  await page.keyboard.press("Escape");

  // Trigger at the very bottom of the viewport: the surface must stay on screen.
  await resize(2);
  await trigger.focus();
  await page.keyboard.press("Enter");
  await placed();
  const box = await menu.boundingBox();
  const height = await page.evaluate(() => innerHeight);
  assert.ok(box.y >= 0 && box.y + box.height <= height + 0.5, "the menu leaves the viewport");
  await page.setViewportSize({ width: 1280, height: 720 });
  return Boolean(point);
}

export async function run({ page, errors, origin }) {
  for (const path of ["/", "/plain"]) await behaves(page, origin, path);
  await keepsStyles(page, origin);
  assert.ok(await placement(page, origin), "the menu never crossed the page overlay");
  assert.deepEqual(errors, []);
}
