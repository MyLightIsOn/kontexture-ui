import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const extension = fileURLToPath(new URL("../dist", import.meta.url));
const hostPage = new URL("../host/index.html", import.meta.url);

const javascript = "text/javascript; charset=utf-8";
const htmlType = "text/html; charset=utf-8";

// Each route is the host page, changed for what a check needs to compare.
const routes = {
  "/": [htmlType, (html) => html],
  // A monospace page: browsers have a separate, smaller default size for that family.
  "/mono": [htmlType, (html) => html.replaceAll('"Comic Sans MS", cursive', "monospace")],
  // Without the hostile styles.
  "/neutral": [htmlType, (html) => html.replace(/<style>[\s\S]*<\/style>/, "")],
  // Loads the components as an ordinary script. The extension stays out.
  "/plain": [
    htmlType,
    (html) => html.replace("</body>", '<script src="/plain.js"></script></body>'),
  ],
  // Neither the extension nor the script.
  "/bare": [htmlType, (html) => html],
};

/** Serves the host page and opens it in Chromium with the built extension loaded. */
export async function launch({ headless }) {
  // Without this Chromium starts anyway, and the only symptom is a timeout.
  if (!existsSync(join(extension, "manifest.json"))) {
    throw new Error("The extension is not built. Run `pnpm build` first.");
  }
  const server = createServer(async (request, response) => {
    const route =
      request.url === "/plain.js"
        ? [javascript, (script) => script, new URL("../dist/plain.js", import.meta.url)]
        : routes[request.url];
    if (!route) {
      response.writeHead(404).end();
      return;
    }
    const [type, change, file = hostPage] = route;
    try {
      const body = change(await readFile(file, "utf8"));
      response.writeHead(200, { "content-type": type });
      response.end(body);
    } catch (error) {
      console.error(error.message);
      response.writeHead(500).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  let profile;
  let starting;
  let closing;
  // Safe to call at any point, including while the browser is still starting, and more than once.
  const close = () =>
    (closing ??= (async () => {
      const context = await starting?.catch(() => undefined);
      try {
        await context?.close();
      } finally {
        server.close();
        server.closeAllConnections();
        const directory = await profile;
        if (directory) await rm(directory, { recursive: true, force: true });
      }
    })());
  // Playwright's own handlers skip the cleanup, so they are turned off below.
  for (const [signal, code] of [
    ["SIGINT", 130],
    ["SIGTERM", 143],
    ["SIGHUP", 129],
  ]) {
    process.on(signal, () => close().finally(() => process.exit(code)));
  }

  try {
    profile = mkdtemp(join(tmpdir(), "kx-fixture-"));
    starting = chromium.launchPersistentContext(await profile, {
      // The full Chromium build. The default headless shell cannot load extensions.
      channel: "chromium",
      headless,
      handleSIGINT: false,
      handleSIGTERM: false,
      handleSIGHUP: false,
      args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    });
    const context = await starting;
    const page = context.pages()[0] ?? (await context.newPage());
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      // The browser asks for a favicon the fixture does not have.
      if (message.type() === "error" && !message.location().url.endsWith("/favicon.ico")) {
        errors.push(message.text());
      }
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const origin = `http://127.0.0.1:${server.address().port}`;
    return { context, page, errors, origin, close };
  } catch (error) {
    await close();
    throw error;
  }
}
