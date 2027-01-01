// A type role is four variables, so it gets one row with a sample and a copy button for each.
import { html } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { copyButton, filterable, plainTable, tableFrame, tokenName } from "./page";
import { matches, typography, type Group, type Row } from "./rows";
import { sources } from "./sources";

interface Role {
  path: string;
  cssVar: string;
  properties: Row[];
}

type Entry = Role | Row;
const isRole = (entry: Entry): entry is Role => "properties" in entry;

/** The last segment of each path is the CSS property it sets. */
const sampleStyle = (role: Role) =>
  [
    ...role.properties.map((row) => `${row.path.split(".").at(-1)}: var(${row.cssVar})`),
    // Code is shown as written.
    ...(role.path === "typography.code" ? ["font-variant-ligatures: none"] : []),
  ].join("; ");

const roleTable = (roles: Role[]) =>
  tableFrame(
    "roles",
    ["Role", "Sample", "Properties"],
    repeat(
      roles,
      (role) => role.path,
      (role) =>
        html`<tr data-path=${role.path}>
          <td><code>${role.path}</code></td>
          <td><span style=${sampleStyle(role)}>The quick brown fox: 0O 1lI =&gt;</span></td>
          <td>
            ${role.properties.map(
              (row) =>
                html`<div class="property" data-path=${row.path}>
                  <span>${tokenName(row)}</span>
                  <span>${row.text}</span>
                  ${copyButton(row.cssVar)}
                </div>`,
            )}
          </td>
        </tr>`,
    ),
  );

export function typographyPage(): HTMLElement {
  const { roles, fonts } = typography(sources);
  const all: Group<Entry> = {
    name: "roles",
    rows: roles.map(({ name, rows }) => ({
      path: `typography.${name}`,
      cssVar: `--kx-typography-${name}`,
      properties: rows,
    })),
  };
  return filterable<Entry>(
    [all, ...fonts],
    (group) => (group.rows.every(isRole) ? roleTable(group.rows) : plainTable(group as Group<Row>)),
    {
      keeps: (entry, query) =>
        isRole(entry) ? entry.properties.some((row) => matches(row, query)) : matches(entry, query),
    },
  );
}
