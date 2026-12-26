import { Blocked, ORIGIN } from "../harness.ts";
import type { Harness } from "../harness.ts";
import { includes } from "../probe.ts";
import type { Probe, State } from "../probe.ts";

const STATUSES = ["Draft", "In review", "Published"];

/** Checks status boxes with the keyboard and confirms a chip appeared for each. */
async function check(h: Harness, ...indexes: number[]) {
  for (const index of indexes) {
    await h.focus("status-option", index);
    await h.press("Space");
  }
  if ((await h.count("chip")) !== indexes.length) {
    throw new Blocked(`checking ${indexes.length} statuses showed ${await h.count("chip")} chips`);
  }
}

const visibleFocus = async (h: Harness) => {
  const active = await h.active();
  return (!active.isBody && active.visible) || "focus fell to the body or a hidden element";
};

const items = async (h: Harness) =>
  (await h.tree()).filter((n) => n.role === "listitem" || n.role === "row").length;

export const probes: Probe[] = [
  {
    id: "control-names",
    seam: "S1.1",
    what: "The search field and the Type select each have an accessible name.",
    async run(h) {
      for (const hook of ["search", "type-select"]) {
        await h.focus(hook);
        const active = await h.active();
        if (active.name === "") return `${hook} has no accessible name`;
      }
      return true;
    },
  },
  {
    id: "status-checks",
    seam: "P",
    what: "Space checks a status box and the box exposes that it is checked.",
    async run(h) {
      await h.focus("status-option", 0);
      const before = await h.active();
      if (before.role !== "checkbox") return `focus landed on role "${before.role}"`;
      await h.press("Space");
      return (await h.active()).props.checked === "true" || "not exposed as checked";
    },
  },
  {
    id: "status-group-name",
    seam: "S1.3",
    what: "The status boxes sit in a group that is named.",
    async run(h) {
      const groups = (await h.tree()).filter((n) => n.role === "group");
      return groups.some((g) => includes(g.name, "status")) || "no group named for Status";
    },
  },
  {
    id: "sections-named",
    seam: "S5.2",
    what: "The filters are a named landmark or group, or the filters and results have headings.",
    async run(h) {
      const tree = await h.tree();
      const landmarks = ["search", "form", "region", "complementary"];
      const named = tree.some((n) => landmarks.includes(n.role) && n.name !== "");
      const headings = tree.filter((n) => n.role === "heading").length;
      return named || headings >= 3 || `no named landmark and ${headings} headings`;
    },
  },
  {
    id: "typing-keeps-focus",
    seam: "S3.7",
    what: "The list filters while the user types and focus stays in the search field.",
    async run(h) {
      const before = await h.count("result");
      await h.focus("search");
      await h.type("invoice");
      if ((await h.count("result")) === before) throw new Blocked("typing did not filter the list");
      if (!(await h.activeIn("search"))) return "focus left the search field";
      await h.type(" 1042");
      const shown = await h.count("result");
      return shown === 1 || `"invoice 1042" shows ${shown} documents, so keystrokes were lost`;
    },
  },
  {
    id: "search-enter",
    seam: "S3.3",
    what: "Enter in the search field keeps the page, the filter and the focus.",
    async run(h) {
      await h.focus("search");
      await h.type("contract");
      const shown = await h.count("result");
      await h.press("Enter");
      if (h.page.url() !== `${ORIGIN}/`) return "the page navigated";
      if ((await h.count("result")) !== shown) return "the filter was lost";
      return (await h.activeIn("search")) || "focus left the search field";
    },
  },
  {
    id: "count-announced",
    seam: "S4.1",
    what: "The new count is in a live region after a filter changes.",
    async run(h) {
      await check(h, 0);
      const count = (await h.texts("result-count"))[0];
      if (!count) throw new Blocked("no result-count text");
      const live = await h.live();
      return live.some((text) => includes(text, count)) || `no live region says "${count}"`;
    },
  },
  {
    id: "empty-announced",
    seam: "S4.5",
    what: "The empty state is in a live region.",
    async run(h) {
      await h.focus("search");
      await h.type("zzzz");
      if ((await h.count("result")) !== 0) throw new Blocked("the list did not empty");
      const live = await h.live();
      return (
        live.some((text) => /\b0\b|\bno\b/i.test(text)) || "no live region reports the empty list"
      );
    },
  },
  {
    id: "list-semantics",
    seam: "S5.7",
    what: "The list or table exposes as many items as are shown, before and after filtering.",
    async run(h) {
      const shown = await h.count("result");
      const exposed = await items(h);
      if (exposed < shown) return `S5.3: ${exposed} items exposed for ${shown} shown`;
      await h.focus("search");
      await h.type("invoice");
      const dropped = shown - (await h.count("result"));
      if (dropped === 0) throw new Blocked("typing did not filter the list");
      const now = await items(h);
      return (
        exposed - now === dropped || `${dropped} documents went away, ${exposed - now} items did`
      );
    },
  },
  {
    id: "chip-remove-reachable",
    seam: "S3.8",
    what: "Tab reaches a chip's remove control.",
    async run(h) {
      await check(h, 0);
      await h.page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      for (let i = 0; i < 40; i++) {
        await h.press("Tab");
        if (await h.activeIn("chip-remove")) return true;
      }
      return "40 presses of Tab never reached it";
    },
  },
  {
    id: "chip-remove-names",
    seam: "S1.2",
    what: "Each chip's remove control has its own name, and the name says which filter it removes.",
    async run(h) {
      await check(h, 0, 1);
      const names: string[] = [];
      for (const index of [0, 1]) {
        await h.focus("chip-remove", index);
        names.push((await h.active()).name);
      }
      if (names.some((n) => n === "")) return "a remove control has no accessible name";
      if (names[0] === names[1]) return `both are named "${names[0]}"`;
      const ok = names.every((n, i) => includes(n, STATUSES[i] ?? ""));
      return ok || `names are "${names.join('" and "')}"`;
    },
  },
  {
    id: "chip-remove-focus",
    seam: "S2.7",
    what: "Removing one of two chips leaves focus on something visible.",
    async run(h) {
      await check(h, 0, 1);
      await h.focus("chip-remove", 0);
      await h.press("Enter");
      if ((await h.count("chip")) !== 1) throw new Blocked("Enter did not remove the chip");
      return visibleFocus(h);
    },
  },
  {
    id: "last-chip-remove-focus",
    seam: "S2.7",
    what: "Removing the only chip leaves focus on something visible.",
    async run(h) {
      await check(h, 0);
      await h.focus("chip-remove", 0);
      await h.press("Enter");
      if ((await h.count("chip")) !== 0) throw new Blocked("Enter did not remove the chip");
      return visibleFocus(h);
    },
  },
  {
    id: "clear-all-focus",
    seam: "S2.3",
    what: "Clear all removes itself, and focus is on something visible afterwards.",
    async run(h) {
      await check(h, 0, 2);
      await h.focus("clear-all");
      await h.press("Enter");
      if ((await h.count("chip")) !== 0) throw new Blocked("Clear all left chips behind");
      return visibleFocus(h);
    },
  },
];

/** Page states axe scans as well as the page as loaded. */
export const states: State[] = [
  (h) => check(h, 0, 1),
  async (h) => {
    await h.focus("search");
    await h.type("zzzz");
  },
];
