/* global getComputedStyle */
import assert from "node:assert/strict";
import { open } from "./helpers.js";

const token = (host) =>
  host.evaluate((element) => {
    const root = element.shadowRoot.querySelector(".kx-root");
    return getComputedStyle(root).getPropertyValue("--kx-color-surface-panel").trim();
  });

export async function run({ page, errors, origin }) {
  for (const [path, registry] of [
    ["/", "polyfill"],
    ["/plain", "native"],
  ]) {
    const host = await open(page, origin, path);
    assert.equal(await host.getAttribute("data-kx-registry"), registry, path);
    assert.equal(await page.getByRole("heading", { name: "Spike panel" }).count(), 1, path);
    assert.equal(await host.locator("kx-panel section").count(), 1, path);

    const light = await token(host);
    await host.evaluate((element) => element.setAttribute("data-kx-theme", "dark"));
    const dark = await token(host);
    assert.ok(light, `token did not resolve in light on ${path}`);
    assert.ok(dark, `token did not resolve in dark on ${path}`);
    assert.notEqual(dark, light, `data-kx-theme did not change the token on ${path}`);
  }
  assert.deepEqual(errors, []);
}
