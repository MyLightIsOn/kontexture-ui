// Spacing, size, radius, border and motion, then elevation, which changes by mode.
import { html } from "lit";
import { filterable, modeTable, plainTable, swatch } from "./page";
import { scales, type Group, type ModeRow, type Row } from "./rows";
import { sources } from "./sources";

const bar = (row: Row) =>
  html`<span class="bar" aria-hidden="true" style="width: var(${row.cssVar})"></span>`;
const box = (style: string) => html`<span class="box" aria-hidden="true" style=${style}></span>`;

/** What to draw for each group. Motion has nothing to draw. */
const samples: Record<string, ((row: Row) => ReturnType<typeof swatch>) | undefined> = {
  Spacing: bar,
  Size: bar,
  Radius: (row) => box(`border-radius: var(${row.cssVar})`),
  Border: (row) => box(`border-width: var(${row.cssVar})`),
};

export function scalesPage(): HTMLElement {
  const { groups, elevation } = scales(sources);
  return filterable<Row | ModeRow>([...groups, { name: "Elevation", rows: elevation }], (group) =>
    group.name === "Elevation"
      ? modeTable(group as Group<ModeRow>, "shadow")
      : plainTable(group as Group<Row>, samples[group.name]),
  );
}
