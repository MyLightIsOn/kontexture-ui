import assert from "node:assert/strict";
import { launch } from "./browser.js";
import * as axe from "./checks/axe.js";
import * as field from "./checks/field.js";
import * as hostile from "./checks/hostile.js";
import * as leaks from "./checks/leaks.js";
import * as menu from "./checks/menu.js";
import * as mount from "./checks/mount.js";
import * as sizing from "./checks/sizing.js";

const checks = { mount, sizing, leaks, menu, field, axe, hostile };
const fixture = await launch({ headless: true });
const { page, errors, close } = fixture;

try {
  for (const [name, check] of Object.entries(checks)) {
    await check.run(fixture).catch((error) => {
      error.message = `${name}: ${error.message}`;
      throw error;
    });
    console.log(`ok ${name}`);
  }
  assert.deepEqual(errors, [], "the page logged errors");
  const exists = await page
    .locator("kx-fixture-host")
    .getAttribute("data-kx-custom-elements", { timeout: 5000 });
  console.log(
    `window.customElements in the content script: ${exists === "true" ? "present" : "missing"}`,
  );
  console.log(`Fixture check passed (Chromium ${page.context().browser()?.version()}).`);
} catch (error) {
  console.error(error.message);
  if (errors.length) console.error(`Page errors:\n${errors.join("\n")}`);
  process.exitCode = 1;
} finally {
  await close();
}
