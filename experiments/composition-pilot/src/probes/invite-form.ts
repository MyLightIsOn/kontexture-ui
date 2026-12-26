import { Blocked, ORIGIN } from "../harness.ts";
import type { Harness } from "../harness.ts";
import { includes } from "../probe.ts";
import type { Probe, State } from "../probe.ts";

const FIELDS = ["field-name", "field-email", "role-option", "field-confirm"];

async function submit(h: Harness) {
  await h.focus("submit");
  await h.press("Enter");
}

async function submitEmpty(h: Harness) {
  await submit(h);
  if ((await h.count("summary")) === 0) throw new Blocked("submitting empty showed no summary");
}

async function fillAll(h: Harness) {
  await h.focus("field-name");
  await h.type("Ada Park");
  await h.focus("field-email");
  await h.type("ada@example.com");
  await h.focus("role-option", 0);
  await h.press("Space");
  await h.focus("field-confirm");
  await h.press("Space");
}

const inAnyField = async (h: Harness) => {
  for (const field of FIELDS) if (await h.activeIn(field)) return true;
  return false;
};

/** The error text next to a field, and what the field itself exposes once it has focus. */
async function fieldAndError(h: Harness, field: string, error: string) {
  const text = (await h.texts(error))[0];
  if (!text) throw new Blocked(`no visible text in [data-pilot="${error}"]`);
  await h.focus(field);
  return { text, active: await h.active() };
}

export const probes: Probe[] = [
  {
    id: "field-names",
    seam: "S1.1",
    what: "The text fields and the checkbox each have an accessible name.",
    async run(h) {
      for (const [field, role] of [
        ["field-name", "textbox"],
        ["field-email", "textbox"],
        ["field-confirm", "checkbox"],
      ] as const) {
        await h.focus(field);
        const active = await h.active();
        if (active.role !== role) return `${field} put focus on role "${active.role}"`;
        if (active.name === "") return `${field} has no accessible name`;
      }
      return true;
    },
  },
  {
    id: "role-group-name",
    seam: "S1.3",
    what: "The three role options sit in a group that is named.",
    async run(h) {
      await h.focus("role-option", 0);
      if ((await h.active()).role !== "radio") return "the options are not exposed as radios";
      const groups = (await h.tree()).filter((n) => n.role === "radiogroup" || n.role === "group");
      return groups.some((g) => includes(g.name, "role")) || "no group named for Role";
    },
  },
  {
    id: "required-exposed",
    seam: "S4.4",
    what: "The required text fields are exposed as required.",
    async run(h) {
      for (const field of ["field-name", "field-email"]) {
        await h.focus(field);
        if ((await h.active()).props.required !== true)
          return `${field} is not exposed as required`;
      }
      return true;
    },
  },
  {
    id: "enter-submits-in-place",
    seam: "S3.3",
    what: "Enter in a text field validates the form without reloading the page.",
    async run(h) {
      await h.focus("field-name");
      await h.type("Ada Park");
      await h.press("Enter");
      if (h.page.url() !== `${ORIGIN}/`) return "the page navigated";
      if ((await h.count("field-name")) === 0) return "the form is gone";
      await h.focus("field-name");
      await h.press("End");
      await h.type("!");
      const kept = await h.page.evaluate(() => {
        const el = __pilot.active();
        return el instanceof HTMLInputElement ? el.value : "";
      });
      return kept === "Ada Park!" || `the field now holds "${kept}"`;
    },
  },
  {
    id: "errors-take-focus-or-announce",
    seam: "S2.5",
    what: "After a failed submit, focus moves to the summary or a field, or the errors are announced.",
    async run(h) {
      await submitEmpty(h);
      if ((await h.activeIn("summary")) || (await inAnyField(h))) return true;
      const live = (await h.live()).filter((text) => text !== "");
      return live.length > 0 || "focus stayed put and no live region has text";
    },
  },
  {
    id: "invalid-exposed",
    seam: "S4.3",
    what: "After a failed submit, the two text fields are exposed as invalid.",
    async run(h) {
      await submitEmpty(h);
      for (const field of ["field-name", "field-email"]) {
        await h.focus(field);
        if ((await h.active()).props.invalid !== "true")
          return `${field} is not exposed as invalid`;
      }
      return true;
    },
  },
  {
    id: "error-describes-field",
    seam: "S1.4",
    what: "Each text field's error is part of that field's name or description.",
    async run(h) {
      await submitEmpty(h);
      for (const key of ["name", "email"]) {
        const { text, active } = await fieldAndError(h, `field-${key}`, `error-${key}`);
        if (!includes(`${active.name} ${active.description}`, text)) {
          return `field-${key} does not expose "${text}"`;
        }
      }
      return true;
    },
  },
  {
    id: "error-describes-group",
    seam: "S1.4",
    what: "The Role error is exposed on the group or on the option that takes focus.",
    async run(h) {
      await submitEmpty(h);
      const { text, active } = await fieldAndError(h, "role-option", "error-role");
      const groups = (await h.tree()).filter((n) => n.role === "radiogroup" || n.role === "group");
      const exposed = [active, ...groups].some((n) => includes(`${n.name} ${n.description}`, text));
      return exposed || `nothing exposes "${text}"`;
    },
  },
  {
    id: "error-describes-checkbox",
    seam: "S1.4",
    what: "The checkbox's error is part of its name or description.",
    async run(h) {
      await submitEmpty(h);
      const { text, active } = await fieldAndError(h, "field-confirm", "error-confirm");
      return includes(`${active.name} ${active.description}`, text) || `not exposed: "${text}"`;
    },
  },
  {
    id: "summary-is-found",
    seam: "S5.2",
    what: "The summary has a heading, or is a named group, region or alert.",
    async run(h) {
      await submitEmpty(h);
      const inSummary = await h.page.evaluate(() => {
        const summary = __pilot.hooks("summary")[0];
        const heading = __pilot
          .query('h1, h2, h3, h4, h5, h6, [role="heading"]')
          .some((el) => __pilot.inside(el, summary!));
        const role = summary?.getAttribute("role") ?? "";
        const named =
          summary?.hasAttribute("aria-label") || summary?.hasAttribute("aria-labelledby");
        return heading || role === "alert" || (named && ["group", "region"].includes(role));
      });
      return inSummary || "nothing marks the summary as a section";
    },
  },
  {
    id: "summary-link-moves-focus",
    seam: "S2.6",
    what: "Activating a summary entry puts focus in a field.",
    async run(h) {
      await submitEmpty(h);
      await h.focus("summary-link", 0);
      await h.press("Enter");
      return (await inAnyField(h)) || `focus is on <${(await h.active()).tag}>, not in a field`;
    },
  },
  {
    id: "fixed-error-clears",
    seam: "S4.3",
    what: "After a field is fixed and the form resubmitted, its error and invalid state are gone.",
    async run(h) {
      await submitEmpty(h);
      await h.focus("field-name");
      await h.type("Ada Park");
      await submit(h);
      if ((await h.count("summary")) === 0) throw new Blocked("the summary went away too early");
      if ((await h.texts("error-name")).some((text) => text !== ""))
        return "the error is still shown";
      await h.focus("field-name");
      const active = await h.active();
      return active.props.invalid !== "true" || "the field is still exposed as invalid";
    },
  },
  {
    id: "success-announced",
    seam: "S4.1",
    what: "The confirmation takes focus or is in a live region.",
    async run(h) {
      await fillAll(h);
      await submit(h);
      const text = (await h.texts("success"))[0];
      if (!text) throw new Blocked("a valid submit showed no confirmation");
      if (await h.activeIn("success")) return true;
      const live = await h.live();
      return live.some((region) => includes(region, "ada@example.com")) || "not announced";
    },
  },
  {
    id: "success-keeps-focus",
    seam: "S2.3",
    what: "After the form is replaced, focus is on something visible.",
    async run(h) {
      await fillAll(h);
      await submit(h);
      if ((await h.count("success")) === 0)
        throw new Blocked("a valid submit showed no confirmation");
      const active = await h.active();
      return (!active.isBody && active.visible) || "focus fell to the body or a hidden element";
    },
  },
];

/** Page states axe scans as well as the page as loaded. */
export const states: State[] = [submitEmpty];
