import { css, html, LitElement, nothing } from "lit";
import { controlStyles } from "./control-styles";

/** Owns its label, control and message, so every reference stays inside one root. */
export class KxField extends LitElement {
  static override properties = {
    label: { type: String },
    error: { type: String },
    value: { type: String },
  };
  static override styles = [
    controlStyles,
    css`
      :host {
        display: grid;
        gap: var(--kx-space-stack-tight);
      }

      p {
        margin: 0;
        color: var(--kx-color-feedback-error-foreground);
      }
    `,
  ];

  declare label: string;
  declare error: string;
  declare value: string;

  constructor() {
    super();
    this.label = "";
    this.error = "";
    this.value = "";
  }

  override render() {
    return html`
      <label for="control">${this.label}</label>
      <input
        id="control"
        .value=${this.value}
        aria-invalid=${this.error ? "true" : nothing}
        aria-describedby=${this.error ? "error" : nothing}
        @input=${this.#input}
      />
      ${this.error ? html`<p id="error">${this.error}</p>` : nothing}
    `;
  }

  #input = (event: Event) => {
    this.value = (event.target as HTMLInputElement).value;
    this.error = "";
    this.dispatchEvent(new CustomEvent("kx-input", { bubbles: true, composed: true }));
  };
}
