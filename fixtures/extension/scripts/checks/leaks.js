import assert from "node:assert/strict";
import { HOST, open, styleOf } from "./helpers.js";

const props = [
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-transform",
  "word-spacing",
  "text-indent",
  "font-style",
  "color",
  "background-color",
  "margin-top",
  "padding-top",
  "border-top-width",
  "border-top-style",
  "box-sizing",
];
const components = [".kx-root", "kx-panel section", "kx-panel h2", "kx-panel > p"];
const pageElements = [
  "html",
  "body",
  "#probe",
  "body > section",
  "body > section h2",
  "body > section button",
];

async function styles(page, selectors) {
  const found = {};
  // `css:light` stays out of shadow roots, so page selectors cannot match a component.
  for (const [name, locator] of selectors) found[name] = await styleOf(locator(page), props);
  return found;
}

const inOverlay = components.map((s) => [s, (page) => page.locator(HOST).locator(s)]);
const inPage = pageElements.map((s) => [s, (page) => page.locator(`css:light=${s}`)]);

export async function run({ page, origin }) {
  // Page CSS must not reach the components.
  await open(page, origin, "/neutral");
  const neutral = await styles(page, inOverlay);
  const host = await open(page, origin, "/");
  assert.deepEqual(await styles(page, inOverlay), neutral, "page styles leaked into the overlay");

  // Component CSS must not reach the page.
  const withExtension = await styles(page, inPage);
  await page.goto(`${origin}/bare`);
  assert.deepEqual(
    withExtension,
    await styles(page, inPage),
    "overlay styles leaked into the page",
  );

  await open(page, origin, "/");
  const panel = host.locator("kx-panel section");
  const light = await styleOf(panel, ["background-color"]);
  await host.evaluate((element) => element.setAttribute("data-kx-theme", "dark"));
  assert.notDeepEqual(await styleOf(panel, ["background-color"]), light, "dark did not reach");
}
