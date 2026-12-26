import assert from "node:assert/strict";
import { open, styleOf } from "./helpers.js";

async function sizes(host) {
  const wrapper = await styleOf(host.locator(".kx-root"), ["font-size"]);
  const panel = await styleOf(host.locator("kx-panel section"), ["padding-top"]);
  return [wrapper["font-size"], panel["padding-top"]];
}

// The tester's browser setting. The overlay follows it; the page's 10px root must not matter.
const overlay = [
  [16, ["14px", "16px"]],
  [20, ["17.5px", "20px"]],
  [12, ["10.5px", "12px"]],
];

export async function run({ context, page, origin }) {
  const session = await context.newCDPSession(page);
  const setting = (standard) => session.send("Page.setFontSizes", { fontSizes: { standard } });
  try {
    for (const [browserSize, expected] of overlay) {
      await setting(browserSize);
      assert.deepEqual(await sizes(await open(page, origin, "/")), expected, `/ at ${browserSize}`);
      const mono = await sizes(await open(page, origin, "/mono"));
      assert.deepEqual(mono, expected, `/mono at ${browserSize}`);
      // A web app keeps rem, so it follows the page. This is the failure on record.
      const plain = await sizes(await open(page, origin, "/plain"));
      assert.deepEqual(plain, ["8.75px", "10px"], `/plain at ${browserSize}`);
    }
  } finally {
    await setting(16);
    await session.detach();
  }
}
