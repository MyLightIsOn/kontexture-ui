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
    const style = (selector) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`the host page is no longer hostile: ${selector} is gone`);
      return getComputedStyle(element);
    };
    // An inline style loses to the page's !important rule, if the rule is still there.
    document.querySelector("#probe").style.boxSizing = "border-box";
    return {
      rootFontSize: style("html").fontSize,
      rootColor: style("html").color,
      rootBackground: style("html").backgroundColor,
      rootLineHeight: style("html").lineHeight,
      rootLetterSpacing: style("html").letterSpacing,
      rootFontFamily: style("html").fontFamily,
      boxSizing: style("#probe").boxSizing,
      // Buttons do not inherit a font, so only the page's * rule reaches this one.
      buttonFontFamily: style("body > section button").fontFamily,
      textTransform: style("#probe").textTransform,
      paragraphMargin: style("#probe").marginTop,
      sectionMargin: style("body > section").marginTop,
      sectionBorder: style("body > section").borderTopStyle,
      headingColor: style("body > section h2").color,
      buttonHeight: style("body > section button").height,
      overlayPosition: style(".overlay").position,
      overlayZIndex: style(".overlay").zIndex,
    };
  });
  const { rootFontFamily, buttonFontFamily, ...exact } = styles;
  for (const fontFamily of [rootFontFamily, buttonFontFamily]) {
    assert.match(fontFamily, /Comic Sans MS/, "the host page no longer sets an odd font");
  }
  for (const [name, expected] of Object.entries({
    rootFontSize: "10px",
    rootColor: "rgb(192, 0, 122)",
    rootBackground: "rgb(232, 255, 176)",
    rootLineHeight: "24px",
    rootLetterSpacing: "1.5px",
    boxSizing: "content-box",
    textTransform: "uppercase",
    paragraphMargin: "40px",
    sectionMargin: "24px",
    sectionBorder: "dashed",
    headingColor: "rgb(0, 122, 31)",
    buttonHeight: "64px",
    overlayPosition: "fixed",
    overlayZIndex: "2147483647",
  })) {
    assert.equal(exact[name], expected, `the host page is no longer hostile: ${name}`);
  }

  console.log(`window.customElements in the content script: ${exists ? "present" : "missing"}`);
  console.log(`Fixture check passed (Chromium ${page.context().browser()?.version()}).`);
} catch (error) {
  console.error(error.message);
  if (errors.length) console.error(`Page errors:\n${errors.join("\n")}`);
  process.exitCode = 1;
} finally {
  await close();
}
