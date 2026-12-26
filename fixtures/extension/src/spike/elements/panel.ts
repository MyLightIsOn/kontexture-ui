import { css, html, LitElement } from "lit";

export class KxPanel extends LitElement {
  static override properties = { heading: { type: String } };
  static override styles = css`
    section {
      display: grid;
      gap: var(--kx-space-panel-gap);
      padding: var(--kx-space-panel-inset);
      background: var(--kx-color-surface-panel);
      color: var(--kx-color-text-primary);
      border: var(--kx-border-width-default) solid var(--kx-color-border-subtle);
      border-radius: var(--kx-radius-panel);
    }

    h2 {
      margin: 0;
      font-size: var(--kx-typography-heading-font-size);
      line-height: var(--kx-typography-heading-line-height);
      font-weight: var(--kx-typography-heading-font-weight);
    }
  `;

  declare heading: string;

  constructor() {
    super();
    this.heading = "";
  }

  override render() {
    return html`
      <section aria-labelledby="heading">
        <h2 id="heading">${this.heading}</h2>
        <slot></slot>
      </section>
    `;
  }
}
