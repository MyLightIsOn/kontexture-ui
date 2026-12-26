/* global document, axe */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { HOST, open } from "./helpers.js";

const require = createRequire(import.meta.url);
const source = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");

// axe runs in the page's main world, against the shared DOM.
async function violations(page) {
  await page.evaluate(source);
  return page.evaluate(async (host) => {
    const result = await axe.run({ include: [[host]] });
    return result.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target),
    }));
  }, HOST);
}

export async function run({ page, origin }) {
  for (const [path, expected] of [
    ["/plain", []],
    // Without form association the outside label cannot name the input.
    ["/", ["label"]],
  ]) {
    await open(page, origin, path);
    const found = await violations(page);
    assert.deepEqual(
      found.map((v) => v.id),
      expected,
      path,
    );

    // Silence proves nothing, so plant a fault inside a shadow root.
    await page.evaluate((host) => {
      const panel = document.querySelector(host).shadowRoot.querySelector("kx-panel");
      panel.shadowRoot.append(document.createElement("img"));
    }, HOST);
    const planted = (await violations(page)).find((v) => v.id === "image-alt");
    assert.ok(planted, `axe did not see into the shadow root on ${path}`);
    assert.ok(Array.isArray(planted.targets[0][0]), "the target does not cross a shadow root");
  }
}
