import { launch } from "./browser.js";

const { context, page, errors, close } = await launch({ headless: false });

// On macOS the browser can stay running with no windows, so watch the tabs as well.
const closed = new Promise((resolve) => {
  const watch = (tab) =>
    tab.on("close", () => {
      if (context.pages().length === 0) resolve();
    });
  context.pages().forEach(watch);
  context.on("page", watch);
  context.on("close", resolve);
  process.once("SIGINT", resolve);
});

try {
  const host = page.locator("kx-fixture-host[data-kx-custom-elements]");
  await host.waitFor({ state: "attached", timeout: 5000 });
  const exists = (await host.getAttribute("data-kx-custom-elements")) === "true";
  console.log(`Fixture open at ${page.url()}`);
  console.log(`window.customElements in the content script: ${exists ? "present" : "missing"}`);
  console.log("Close the window to stop.");
  await closed;
} catch (error) {
  console.error(error.message);
  if (errors.length) console.error(`Page errors:\n${errors.join("\n")}`);
  process.exitCode = 1;
} finally {
  await close();
}
