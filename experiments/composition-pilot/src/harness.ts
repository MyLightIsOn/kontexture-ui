// Loads one generated page in Chromium with the network closed, and gives the probes a small set of
// keyboard and accessibility-tree operations that work the same for plain HTML and for shadow DOM.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize, sep } from "node:path";
import { chromium } from "playwright";
import type { Browser, BrowserContext, CDPSession, Page } from "playwright";

const require = createRequire(import.meta.url);
// Shoelace exports no package.json, so the folder is found next to this package's own.
const shoelaceDir = join(import.meta.dirname, "../node_modules/@shoelace-style/shoelace/cdn");
export const axeSource = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");

export const ORIGIN = "http://pilot.test";

const types: Record<string, string> = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};

export interface AxNode {
  role: string;
  name: string;
  description: string;
  props: Record<string, unknown>;
}

export interface ActiveInfo extends AxNode {
  tag: string;
  isBody: boolean;
  visible: boolean;
}

/** Thrown when the harness could not drive the page far enough to judge. Not a pass or a fail. */
export class Blocked extends Error {}

// Runs in the page. Everything here walks open shadow roots, because a hook or the focused element
// can sit inside one.
function pageHelpers() {
  const visible = (el: Element): boolean => {
    // A host with `display: contents` has no box of its own, so look at what it renders.
    if (getComputedStyle(el).display === "contents") {
      return [...(el.shadowRoot?.children ?? []), ...el.children].some(visible);
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && el.checkVisibility({ visibilityProperty: true });
  };
  const walk = (root: Document | ShadowRoot | Element, out: Element[], selector: string) => {
    for (const el of root.querySelectorAll("*")) {
      if (el.matches(selector)) out.push(el);
      if (el.shadowRoot) walk(el.shadowRoot, out, selector);
    }
    return out;
  };
  const query = (selector: string) => walk(document, [], selector);
  const hooks = (name: string) => query(`[data-pilot="${name}"]`).filter(visible);
  const active = () => {
    let el = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    return el;
  };
  // Composed-tree ancestors: through slots and out of shadow roots.
  const parent = (node: Node): Node | null =>
    (node instanceof Element && node.assignedSlot) ||
    node.parentNode ||
    (node instanceof ShadowRoot ? node.host : null);
  const inside = (el: Node | null, container: Element) => {
    for (let node = el; node; node = parent(node)) if (node === container) return true;
    return false;
  };
  // Text as rendered through slots and shadow roots. textContent follows neither, so it misses a
  // message slotted into a component that has the live region in its shadow root.
  const text = (node: Node): string => {
    if (node instanceof Text) return node.data;
    if (node instanceof HTMLStyleElement || node instanceof HTMLScriptElement) return "";
    const assigned = node instanceof HTMLSlotElement ? node.assignedNodes({ flatten: true }) : [];
    const root = (node instanceof Element && node.shadowRoot) || node;
    return [...(assigned.length > 0 ? assigned : root.childNodes)].map(text).join("");
  };
  const live = () =>
    query(
      '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"], output',
    ).map((el) => text(el).replace(/\s+/g, " ").trim());
  return { visible, query, hooks, active, inside, live };
}

declare global {
  var __pilot: ReturnType<typeof pageHelpers>;
}

export class Harness {
  blockedRequests: string[] = [];
  pageErrors: string[] = [];
  #context: BrowserContext;
  #cdp!: CDPSession;
  page!: Page;

  private constructor(context: BrowserContext) {
    this.#context = context;
  }

  static async open(browser: Browser, html: string): Promise<Harness> {
    const context = await browser.newContext({
      reducedMotion: "reduce",
      viewport: { width: 1280, height: 800 },
    });
    const h = new Harness(context);
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== ORIGIN) {
        h.blockedRequests.push(url.href);
        return route.abort();
      }
      if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: html });
      if (url.pathname.startsWith("/shoelace/")) {
        const file = normalize(join(shoelaceDir, url.pathname.slice("/shoelace/".length)));
        if (file.startsWith(shoelaceDir + sep)) {
          try {
            const body = await readFile(file);
            return route.fulfill({ contentType: types[extname(file)] ?? "text/plain", body });
          } catch {
            // Falls through to the 404.
          }
        }
      }
      return route.fulfill({ status: 404, body: "" });
    });
    await context.addInitScript(`globalThis.__pilot = (${pageHelpers.toString()})();`);
    h.page = await context.newPage();
    h.page.on("pageerror", (error) => h.pageErrors.push(error.message));
    await h.page.goto(ORIGIN + "/", { waitUntil: "load" });
    // Custom elements upgrade after load when they come from an autoloader.
    await h.page.evaluate(async () => {
      const pending = [...document.querySelectorAll(":not(:defined)")].map((el) =>
        customElements.whenDefined(el.localName),
      );
      await Promise.race([Promise.allSettled(pending), new Promise((r) => setTimeout(r, 3000))]);
    });
    h.#cdp = await context.newCDPSession(h.page);
    await h.#cdp.send("Accessibility.enable");
    await h.settle();
    return h;
  }

  async close() {
    await this.#context.close();
  }

  /** Waits for handlers, re-renders and short transitions to finish. */
  async settle(ms = 350) {
    await this.page.waitForTimeout(ms);
  }

  async press(key: string, times = 1) {
    for (let i = 0; i < times; i++) {
      await this.page.keyboard.press(key);
      await this.settle(i === times - 1 ? 350 : 80);
    }
  }

  async type(text: string) {
    await this.page.keyboard.type(text);
    await this.settle();
  }

  /** How many visible elements carry the hook. */
  count(hook: string): Promise<number> {
    return this.page.evaluate((name) => __pilot.hooks(name).length, hook);
  }

  /** Text of each visible element that carries the hook. */
  texts(hook: string): Promise<string[]> {
    return this.page.evaluate(
      (name) => __pilot.hooks(name).map((el) => (el.textContent ?? "").replace(/\s+/g, " ").trim()),
      hook,
    );
  }

  /**
   * Moves focus to a hook the way a script can. A hook on a component that does not pass focus on
   * falls back to the first tabbable element inside it. Throws Blocked when nothing takes focus,
   * so a control the keyboard cannot reach is never driven as if it could be.
   */
  async focus(hook: string, index = 0) {
    const outcome = await this.page.evaluate(
      ([name, i]) => {
        const el = __pilot.hooks(name)[i];
        if (!(el instanceof HTMLElement)) return "missing";
        el.focus();
        if (__pilot.inside(__pilot.active(), el)) return "ok";
        const tabbable = __pilot
          .query('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')
          .find((candidate) => __pilot.inside(candidate, el) && __pilot.visible(candidate));
        if (tabbable instanceof HTMLElement) tabbable.focus();
        return __pilot.inside(__pilot.active(), el) ? "ok" : "unfocusable";
      },
      [hook, index] as const,
    );
    if (outcome === "missing") {
      throw new Blocked(`no visible [data-pilot="${hook}"] at index ${index}`);
    }
    if (outcome === "unfocusable") {
      throw new Blocked(`[data-pilot="${hook}"] at index ${index} does not take focus`);
    }
    await this.settle(80);
  }

  /** True when the focused element is the hook or inside it, in the composed tree. */
  activeIn(hook: string, index?: number): Promise<boolean> {
    return this.page.evaluate(
      ([name, i]) => {
        const all = __pilot.hooks(name);
        const targets = i === undefined ? all : all.slice(i, i + 1);
        return targets.some((el) => __pilot.inside(__pilot.active(), el));
      },
      [hook, index] as const,
    );
  }

  /** The focused element as the accessibility tree reports it. */
  async active(): Promise<ActiveInfo> {
    const dom = await this.page.evaluate(() => {
      const el = __pilot.active();
      return {
        tag: el?.localName ?? "",
        isBody: !el || el === document.body || el === document.documentElement,
        visible: !!el && __pilot.visible(el),
      };
    });
    const { result } = await this.#cdp.send("Runtime.evaluate", {
      expression: "__pilot.active()",
    });
    let node: AxNode = { role: "", name: "", description: "", props: {} };
    if (result.objectId) {
      const { nodes } = await this.#cdp.send("Accessibility.getPartialAXTree", {
        objectId: result.objectId,
        fetchRelatives: false,
      });
      const first = nodes.find((n) => !n.ignored);
      if (first) node = flatten(first);
    }
    return { ...dom, ...node };
  }

  /** Every node the accessibility tree exposes, shadow roots included. */
  async tree(): Promise<AxNode[]> {
    const { nodes } = await this.#cdp.send("Accessibility.getFullAXTree");
    return nodes.filter((n) => !n.ignored).map(flatten);
  }

  /** Text of every live region in the page, empty ones included. */
  live(): Promise<string[]> {
    return this.page.evaluate(() => __pilot.live());
  }

  /** Runs axe on the page as it stands and returns the violated rule ids. */
  async axe(): Promise<string[]> {
    await this.page.evaluate(axeSource);
    return this.page.evaluate(async () => {
      const axe = (
        globalThis as unknown as { axe: { run(): Promise<{ violations: { id: string }[] }> } }
      ).axe;
      return (await axe.run()).violations.map((v) => v.id);
    });
  }
}

interface RawAx {
  role?: { value?: unknown };
  name?: { value?: unknown };
  description?: { value?: unknown };
  properties?: { name: string; value: { value?: unknown } }[];
}

function flatten(n: RawAx): AxNode {
  const text = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
  return {
    role: text(n.role?.value),
    name: text(n.name?.value),
    description: text(n.description?.value),
    props: Object.fromEntries((n.properties ?? []).map((p) => [p.name, p.value.value])),
  };
}

export function launch(): Promise<Browser> {
  return chromium.launch();
}
