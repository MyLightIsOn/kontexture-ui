// What the token pages share: the filter, the copy button and the tables.
import { html, render, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import "./mode-sample";
import { matches, type Group, type ModeRow, type Row } from "./rows";

const styles = html`<style>
  .tk {
    font-family: var(--kx-typography-body-font-family);
    font-size: var(--kx-typography-body-font-size);
    line-height: var(--kx-typography-body-line-height);
    color: var(--kx-color-text-primary);
  }
  .tk h2 {
    font-size: var(--kx-typography-heading-font-size);
    line-height: var(--kx-typography-heading-line-height);
    margin-block: var(--kx-space-stack-loose) var(--kx-space-stack-tight);
  }
  .tk input,
  .tk button {
    font: inherit;
    color: inherit;
    background: var(--kx-color-surface-panel);
    border: var(--kx-border-width-default) solid var(--kx-color-border-control);
    border-radius: var(--kx-radius-control);
    min-height: var(--kx-size-control-height-md);
    padding-inline: var(--kx-space-control-inset-inline);
  }
  .tk input {
    display: block;
  }
  .tk :focus-visible {
    outline: var(--kx-focus-ring-width) solid var(--kx-color-border-focus);
    outline-offset: var(--kx-focus-ring-offset);
  }
  .tk .scroll {
    /* Keeps the hidden text inside, so it cannot widen the page. */
    position: relative;
    overflow-x: auto;
  }
  .tk table {
    width: 100%;
    border-collapse: collapse;
  }
  .tk th,
  .tk td {
    text-align: start;
    vertical-align: middle;
    padding: var(--kx-space-control-gap);
    border-block-end: var(--kx-border-width-default) solid var(--kx-color-border-subtle);
  }
  .tk code {
    font-family: var(--kx-typography-code-font-family);
    font-size: var(--kx-typography-code-font-size);
    font-variant-ligatures: none;
  }
  .tk .var {
    display: block;
    color: var(--kx-color-text-secondary);
  }
  .tk .swatch {
    display: block;
    width: var(--kx-size-control-height-lg);
    height: var(--kx-size-control-height-lg);
    border: var(--kx-border-width-default) solid var(--kx-color-border-subtle);
  }
  .tk .bar {
    display: block;
    height: var(--kx-size-icon-sm);
    background: var(--kx-color-text-secondary);
  }
  .tk .box {
    display: block;
    width: var(--kx-size-control-height-lg);
    height: var(--kx-size-control-height-lg);
    border: var(--kx-border-width-default) solid var(--kx-color-text-secondary);
  }
  .tk .property {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--kx-space-inline-default);
    padding-block: var(--kx-space-inline-tight);
  }
  .tk .hidden,
  .tk .status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>`;

/** The pending reset of each button, so a second click gets its full two seconds. */
const resets = new WeakMap<HTMLButtonElement, ReturnType<typeof setTimeout>>();

async function copy(button: HTMLButtonElement, cssVar: string) {
  const text = `var(${cssVar})`;
  let result = "Copied";
  try {
    // Missing outside a secure page, and refused without permission.
    await navigator.clipboard.writeText(text);
  } catch {
    result = "Copy failed";
  }
  const word = button.querySelector("span")!;
  word.textContent = result;
  const status = button.closest(".tk")?.querySelector(".status");
  if (status) status.textContent = `${result}: ${text}`;
  clearTimeout(resets.get(button));
  resets.set(
    button,
    setTimeout(() => {
      word.textContent = "Copy";
      // Emptied, so the same copy is announced again next time.
      if (status) status.textContent = "";
    }, 2000),
  );
}

// The variable is read out but not shown, so the name holds the visible word (an axe rule).
export const copyButton = (cssVar: string) =>
  html`<button
    type="button"
    @click=${(event: Event) => copy(event.currentTarget as HTMLButtonElement, cssVar)}
  >
    <span>Copy</span>
    <span class="hidden">var(${cssVar})</span>
  </button>`;

export const tokenName = (row: { path: string; cssVar: string }) =>
  html`<code>${row.path}</code><code class="var">${row.cssVar}</code>`;

/** A group's name as a heading: "line-height" reads "Line height". */
const title = (name: string) => name.charAt(0).toUpperCase() + name.slice(1).replaceAll("-", " ");

/** A wide table scrolls on its own, and can be reached by keyboard to do it. */
export const tableFrame = (label: string, head: string[], body: unknown) =>
  html`<div class="scroll" role="region" aria-label="${title(label)} tokens" tabindex="0">
    <table>
      <thead>
        <tr>
          ${head.map((title) => html`<th scope="col">${title}</th>`)}
        </tr>
      </thead>
      <tbody>
        ${body}
      </tbody>
    </table>
  </div>`;

/** A colored square. It says nothing the value beside it does not. */
export const swatch = (style: string) =>
  html`<span class="swatch" aria-hidden="true" style=${style}></span>`;

/** Name, value and copy, with a sample column if there is something to draw. */
export const plainTable = (group: Group, sample?: (row: Row) => TemplateResult) =>
  tableFrame(
    group.name,
    ["Token", ...(sample ? ["Sample"] : []), "Value", "CSS"],
    repeat(
      group.rows,
      (row) => row.path,
      (row) =>
        html`<tr data-path=${row.path}>
          <td>${tokenName(row)}</td>
          ${sample ? html`<td>${sample(row)}</td>` : ""}
          <td>${row.text}${row.alias ? html`<code class="var">${row.alias}</code>` : ""}</td>
          <td>${copyButton(row.cssVar)}</td>
        </tr>`,
    ),
  );

export const modeTable = (group: Group<ModeRow>, kind: "color" | "shadow") =>
  tableFrame(
    group.name,
    ["Token", "Light", "Dark", "CSS"],
    repeat(
      group.rows,
      (row) => row.path,
      (row) =>
        html`<tr data-path=${row.path}>
          <td>${tokenName(row)}</td>
          ${(["light", "dark"] as const).map(
            (mode) =>
              html`<td>
                <docs-mode-sample
                  mode=${mode}
                  kind=${kind}
                  .cssVar=${row.cssVar}
                  .value=${row[mode]}
                ></docs-mode-sample>
              </td>`,
          )}
          <td>${copyButton(row.cssVar)}</td>
        </tr>`,
    ),
  );

/** The groups under a filter by name. A group with no match is left out. */
export function filterable<T extends { path: string; cssVar: string }>(
  groups: Group<T>[],
  table: (group: Group<T>) => TemplateResult,
  { keeps = matches, note }: { keeps?: (row: T, query: string) => boolean; note?: string } = {},
): HTMLElement {
  const page = document.createElement("div");
  page.className = "tk";
  const draw = (query: string) => {
    const shown = groups
      .map((group) => ({ ...group, rows: group.rows.filter((row) => keeps(row, query)) }))
      .filter((group) => group.rows.length);
    render(
      html`${styles} ${note ? html`<p>${note}</p>` : ""}
        <label>
          Filter by name
          <input
            type="search"
            @input=${(event: Event) => draw((event.currentTarget as HTMLInputElement).value)}
          />
        </label>
        <p class="status" role="status"></p>
        ${repeat(
          shown,
          (group) => group.name,
          (group) =>
            html`<h2>${title(group.name)}</h2>
              ${table(group)}`,
        )}
        <p role="status">${shown.length ? "" : `No token on this page matches "${query}".`}</p>`,
      page,
    );
  };
  draw("");
  return page;
}
