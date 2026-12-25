/* global document, getComputedStyle */
import assert from "node:assert/strict";
import { launch } from "./browser.js";

const HOST = "kx-fixture-host";
const { page, errors, close } = await launch({ headless: true });

const token = () =>
  page.evaluate((host) => {
    const panel = document.querySelector(host).shadowRoot.querySelector(".panel");
    return getComputedStyle(panel).getPropertyValue("--kx-color-surface-panel").trim();
  }, HOST);

try {
  const host = page.locator(`${HOST}[data-kx-custom-elements]`);
  await host.waitFor({ state: "attached", timeout: 5000 });
  const exists = (await host.getAttribute("data-kx-custom-elements")) === "true";

  const light = await token();
  await host.evaluate((element) => element.setAttribute("data-kx-theme", "dark"));
  const dark = await token();
  assert.ok(light, "token did not resolve in light");
  assert.ok(dark, "token did not resolve in dark");
  assert.notEqual(dark, light, "data-kx-theme did not change the token");
  assert.deepEqual(errors, []);

  // The page has to stay hostile, or the fixture tests nothing.
  const styles = await page.evaluate(() => {
    const probe = getComputedStyle(document.querySelector("#probe"));
    return {
      rootFontSize: getComputedStyle(document.documentElement).fontSize,
      boxSizing: probe.boxSizing,
      fontFamily: probe.fontFamily,
      textTransform: probe.textTransform,
    };
  });
  assert.equal(styles.rootFontSize, "10px");
  assert.equal(styles.boxSizing, "content-box");
  assert.match(styles.fontFamily, /Comic Sans MS/);
  assert.equal(styles.textTransform, "uppercase");

  console.log(`window.customElements in the content script: ${exists ? "present" : "missing"}`);
  console.log(`Fixture check passed (Chromium ${page.context().browser()?.version()}).`);
} catch (error) {
  console.error(error.message);
  if (errors.length) console.error(`Page errors:\n${errors.join("\n")}`);
  process.exitCode = 1;
} finally {
  await close();
}
