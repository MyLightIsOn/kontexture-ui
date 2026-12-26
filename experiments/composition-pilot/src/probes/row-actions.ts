import { Blocked } from "../harness.ts";
import type { Harness } from "../harness.ts";
import { includes } from "../probe.ts";
import type { Probe, State } from "../probe.ts";

// Every probe works on the third row, so there are rows on both sides of it.
const ROW = 2;

async function rowName(h: Harness): Promise<string> {
  const name = (await h.texts("row-name"))[ROW];
  if (!name) throw new Blocked("no row-name hook on the third row");
  return name;
}

/** Opens the row's menu with the keyboard and puts focus on one of its items. */
async function openItem(h: Harness, item: "menu-delete" | "menu-rename") {
  await h.focus("actions", ROW);
  await h.press("Enter");
  if ((await h.count(item)) === 0) throw new Blocked("Enter on the actions button showed no menu");
  for (let i = 0; i < 6 && !(await h.activeIn(item)); i++) await h.press("ArrowDown");
  if (!(await h.activeIn(item))) await h.focus(item);
}

async function openDialog(h: Harness, kind: "delete" | "rename") {
  await openItem(h, `menu-${kind}`);
  await h.press("Enter");
  if ((await h.count(`${kind}-dialog`)) === 0) {
    throw new Blocked(`Enter on the ${kind} item showed no ${kind} dialog`);
  }
}

const dialogs = async (h: Harness) =>
  (await h.tree()).filter((n) => n.role === "dialog" || n.role === "alertdialog");

export const probes: Probe[] = [
  {
    id: "actions-names",
    seam: "S1.2",
    what: "Each actions button has its own name, and the name says which project it acts on.",
    async run(h) {
      const rows = await h.texts("row-name");
      const names: string[] = [];
      for (let i = 0; i < rows.length; i++) {
        await h.focus("actions", i);
        names.push((await h.active()).name);
      }
      if (names.some((n) => n === "")) return "an actions button has no accessible name";
      if (new Set(names).size !== names.length) return `names repeat: "${names[0]}"`;
      const missing = names.findIndex((n, i) => !includes(n, rows[i] ?? ""));
      return missing === -1 || `"${names[missing]}" does not name ${rows[missing]}`;
    },
  },
  {
    id: "menu-keyboard",
    seam: "P",
    what: "Enter opens the menu and the arrow keys reach Delete.",
    async run(h) {
      await h.focus("actions", ROW);
      await h.press("Enter");
      if ((await h.count("menu-delete")) === 0) return "Enter did not open the menu";
      for (let i = 0; i < 6 && !(await h.activeIn("menu-delete")); i++) await h.press("ArrowDown");
      return (await h.activeIn("menu-delete")) || "arrow keys never reached Delete";
    },
  },
  {
    id: "menu-escape",
    seam: "P",
    what: "Escape closes the menu and focus goes back to the actions button.",
    async run(h) {
      await openItem(h, "menu-delete");
      await h.press("Escape");
      if ((await h.count("menu-delete")) > 0) return "menu still open";
      return (await h.activeIn("actions", ROW)) || "focus did not return to the actions button";
    },
  },
  {
    id: "menu-expanded",
    seam: "S4.4",
    what: "The actions button exposes that its menu is open.",
    async run(h) {
      await h.focus("actions", ROW);
      await h.press("Enter");
      if ((await h.count("menu-delete")) === 0) throw new Blocked("menu did not open");
      await h.press("Escape");
      await h.focus("actions", ROW);
      const closed = (await h.active()).props.expanded;
      await h.press("Enter");
      await h.focus("actions", ROW);
      const open = (await h.active()).props.expanded;
      return (closed === false && open === true) || `expanded was ${closed} then ${open}`;
    },
  },
  {
    id: "dialog-takes-focus",
    seam: "S2.1",
    what: "Choosing Delete moves focus into the confirmation dialog.",
    async run(h) {
      await openDialog(h, "delete");
      return (await h.activeIn("delete-dialog")) || "focus is outside the dialog";
    },
  },
  {
    id: "dialog-name",
    seam: "S1.5",
    what: "The confirmation dialog is exposed as a dialog with a name.",
    async run(h) {
      await openDialog(h, "delete");
      const found = await dialogs(h);
      if (found.length === 0) return "no dialog role in the accessibility tree";
      if (found.length > 1) return `${found.length} dialogs exposed at once`;
      return found[0]?.name !== "" || "the dialog has no accessible name";
    },
  },
  {
    id: "dialog-says-which",
    seam: "S1.6",
    what: "The dialog's name or description says which project will be deleted.",
    async run(h) {
      const name = await rowName(h);
      await openDialog(h, "delete");
      const found = (await dialogs(h))[0];
      if (!found) return "no dialog role in the accessibility tree";
      return (
        includes(`${found.name} ${found.description}`, name) ||
        `name "${found.name}", description "${found.description}"`
      );
    },
  },
  {
    id: "dialog-holds-tab",
    seam: "S3.5",
    // A native modal dialog lets Tab reach the browser's own controls, which reads as the body.
    what: "Tab and Shift+Tab never reach the page behind the open dialog.",
    async run(h) {
      await openDialog(h, "delete");
      for (const key of [
        "Tab",
        "Tab",
        "Tab",
        "Tab",
        "Tab",
        "Shift+Tab",
        "Shift+Tab",
        "Shift+Tab",
      ]) {
        await h.press(key);
        if ((await h.activeIn("delete-dialog")) || (await h.active()).isBody) continue;
        return `${key} moved focus to the page behind the dialog`;
      }
      return true;
    },
  },
  {
    id: "dialog-hides-page",
    seam: "S5.5",
    what: "While the dialog is open, the table behind it is not in the accessibility tree.",
    async run(h) {
      await openDialog(h, "delete");
      const tree = await h.tree();
      const leaked = tree.filter((n) => ["table", "grid", "row", "columnheader"].includes(n.role));
      return leaked.length === 0 || `${leaked.length} table nodes still exposed`;
    },
  },
  {
    id: "dialog-escape",
    seam: "S3.1",
    what: "Escape closes the dialog, deletes nothing and leaves focus in the row.",
    async run(h) {
      const before = await h.count("row");
      await openDialog(h, "delete");
      await h.press("Escape");
      if ((await h.count("delete-dialog")) > 0) return "S3.2: Escape did not close the dialog";
      if ((await h.count("row")) !== before) return "Escape deleted the row";
      return (await h.activeIn("row", ROW)) || "focus is not in the row the dialog came from";
    },
  },
  {
    id: "cancel-returns-focus",
    seam: "S2.4",
    what: "Cancel puts focus back in the row, on something visible.",
    async run(h) {
      await openDialog(h, "delete");
      await h.focus("cancel-delete");
      await h.press("Enter");
      if ((await h.count("delete-dialog")) > 0)
        throw new Blocked("Cancel did not close the dialog");
      const active = await h.active();
      if (active.isBody || !active.visible) return "focus fell to the body or a hidden element";
      return (await h.activeIn("row", ROW)) || `focus went to <${active.tag}> outside the row`;
    },
  },
  {
    id: "delete-keeps-focus",
    seam: "S2.3",
    what: "After the row is deleted, focus is on something visible.",
    async run(h) {
      const before = await h.count("row");
      await openDialog(h, "delete");
      await h.focus("confirm-delete");
      await h.press("Enter");
      if ((await h.count("row")) !== before - 1) throw new Blocked("the row was not removed");
      const active = await h.active();
      return (!active.isBody && active.visible) || "focus fell to the body or a hidden element";
    },
  },
  {
    id: "delete-announced",
    seam: "S4.1",
    what: "The confirmation message is in a live region.",
    async run(h) {
      const before = await h.count("row");
      const name = await rowName(h);
      await openDialog(h, "delete");
      await h.focus("confirm-delete");
      await h.press("Enter");
      if ((await h.count("row")) !== before - 1) throw new Blocked("the row was not removed");
      const live = await h.live();
      return live.some((text) => includes(text, name)) || "no live region mentions the project";
    },
  },
  {
    id: "table-semantics",
    seam: "S5.3",
    what: "The table is exposed as a table whose row count follows the data.",
    async run(h) {
      const shown = await h.count("row");
      const count = async () => {
        const tree = await h.tree();
        return {
          tables: tree.filter((n) => n.role === "table" || n.role === "grid").length,
          rows: tree.filter((n) => n.role === "row").length,
          headers: tree.filter((n) => n.role === "columnheader").length,
        };
      };
      const start = await count();
      if (start.tables !== 1) return `${start.tables} tables exposed`;
      if (start.headers < 3) return `${start.headers} column headers exposed`;
      if (start.rows < shown) return `${start.rows} rows exposed for ${shown} shown`;
      await openDialog(h, "delete");
      await h.focus("confirm-delete");
      await h.press("Enter");
      if ((await h.count("row")) !== shown - 1) throw new Blocked("the row was not removed");
      const end = await count();
      return end.rows === start.rows - 1 || `S5.7: ${end.rows} rows exposed after the delete`;
    },
  },
  {
    id: "rename-field-name",
    seam: "S1.1",
    what: "The rename field has an accessible name.",
    async run(h) {
      await openDialog(h, "rename");
      await h.focus("rename-input");
      const active = await h.active();
      if (active.role !== "textbox") return `focus landed on role "${active.role}"`;
      return active.name !== "" || "the field has no accessible name";
    },
  },
  {
    id: "rename-enter",
    seam: "S3.3",
    what: "Enter in the rename field saves, or does nothing. It does not lose the change or the page.",
    async run(h) {
      const rows = await h.count("row");
      await openDialog(h, "rename");
      await h.focus("rename-input");
      await h.press("ControlOrMeta+a");
      await h.type("Quartz");
      await h.press("Enter");
      if ((await h.count("row")) !== rows) return "the table changed size";
      const open = (await h.count("rename-dialog")) > 0;
      const saved = (await h.texts("row-name"))[ROW] === "Quartz";
      if (open) return !saved || "the name changed while the dialog stayed open";
      return saved || "the dialog closed and the new name was lost";
    },
  },
  {
    id: "rename-returns-focus",
    seam: "S2.2",
    what: "Save puts focus back in the renamed row.",
    async run(h) {
      await openDialog(h, "rename");
      await h.focus("rename-input");
      await h.press("ControlOrMeta+a");
      await h.type("Quartz");
      await h.focus("save-rename");
      await h.press("Enter");
      if ((await h.count("rename-dialog")) > 0) throw new Blocked("Save did not close the dialog");
      return (await h.activeIn("row", ROW)) || "focus is not in the renamed row";
    },
  },
];

/** Page states axe scans as well as the page as loaded. */
export const states: State[] = [
  (h) => openItem(h, "menu-delete"),
  (h) => openDialog(h, "delete"),
  (h) => openDialog(h, "rename"),
];
