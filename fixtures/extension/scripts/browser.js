import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const extension = fileURLToPath(new URL("../dist", import.meta.url));
const hostPage = new URL("../host/index.html", import.meta.url);

/** Serves the host page and opens it in Chromium with the built extension loaded. */
export async function launch({ headless }) {
  const server = createServer(async (request, response) => {
    if (request.url !== "/") {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(await readFile(hostPage));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const profile = await mkdtemp(join(tmpdir(), "kx-fixture-"));
  let context;
  const close = async () => {
    await context?.close();
    server.close();
    server.closeAllConnections();
    await rm(profile, { recursive: true, force: true });
  };

  try {
    context = await chromium.launchPersistentContext(profile, {
      // The full Chromium build. The default headless shell cannot load extensions.
      channel: "chromium",
      headless,
      // Headed, start.js handles Ctrl-C itself so that the profile still gets removed.
      handleSIGINT: headless,
      args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    });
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
    return { context, page, errors, close };
  } catch (error) {
    await close();
    throw error;
  }
}
