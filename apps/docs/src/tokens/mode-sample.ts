// One token in one mode. A shadow root, because `data-kx-theme` only works on a host.
import tokens from "@kontexture/tokens/tokens.css?inline";
import { css, html, LitElement, unsafeCSS } from "lit";
import type { Value } from "./rows";

class ModeSample extends LitElement {
  static override properties = {
    mode: {},
    kind: {},
    cssVar: { attribute: false },
    value: { attribute: false },
  };

  declare mode: "light" | "dark";
  declare kind: "color" | "shadow";
  declare cssVar: string;
  declare value: Value;

  static override styles = [
    unsafeCSS(tokens),
    css`
      :host {
        display: flex;
        align-items: center;
        gap: var(--kx-space-inline-default);
        padding: var(--kx-space-control-gap);
        background: var(--kx-color-surface-canvas);
        color: var(--kx-color-text-primary);
      }
      .swatch {
        flex: none;
        width: var(--kx-size-control-height-lg);
        height: var(--kx-size-control-height-lg);
        border: var(--kx-border-width-default) solid var(--kx-color-border-subtle);
        border-radius: var(--kx-radius-control);
      }
      .alias {
        display: block;
        color: var(--kx-color-text-secondary);
      }
    `,
  ];

  protected override willUpdate() {
    if (this.mode === "dark") this.dataset.kxTheme = "dark";
    else delete this.dataset.kxTheme;
  }

  protected override render() {
    const sample =
      this.kind === "shadow"
        ? `box-shadow: var(${this.cssVar}); background: var(--kx-color-surface-raised)`
        : `background: var(${this.cssVar})`;
    return html`<span class="swatch" style=${sample}></span>
      <span>
        ${this.value.text}
        <span class="alias">${this.value.alias?.replace("primitive.color.", "")}</span>
      </span>`;
  }
}

customElements.define("docs-mode-sample", ModeSample);
