import { html, nothing } from "lit";
import { KxInput } from "../input/input";
import { replayed } from "../shared/form-element";
import { styles } from "./styles";

const icon = html`<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="6.5" />
  <path d="M8 4.5v4M8 11v.5" />
</svg>`;

/**
 * A text input with its label, description and error message, all in one shadow root, so every
 * reference between them is valid. It has everything `KxInput` has.
 */
export class KxField extends KxInput {
  static override styles = styles;

  static override properties = { label: replayed, description: replayed, error: replayed };

  static override get observedAttributes() {
    return [...super.observedAttributes, "label", "description", "error"];
  }

  get label(): string {
    return this.getAttribute("label") ?? "";
  }

  set label(value: string) {
    this.write("label", value);
  }

  get description(): string {
    return this.getAttribute("description") ?? "";
  }

  set description(value: string) {
    this.write("description", value);
  }

  /** The message to show. While there is one, the input is marked invalid. */
  get error(): string {
    return this.getAttribute("error") ?? "";
  }

  set error(value: string) {
    this.write("error", value);
  }

  override render() {
    const { label, description, error } = this;
    const describedBy = [description && "description", error && "error"].filter(Boolean).join(" ");
    // The error paragraph stays, empty, because a live region has to exist before its text does.
    // prettier-ignore
    return html`${label ? html`<label for="control">${label}</label>` : nothing}
      ${description ? html`<p id="description">${description}</p>` : nothing}
      ${this.renderControl(Boolean(error), describedBy)}
      <p id="error" aria-live="polite" class=${error ? "shown" : nothing}>${error ? html`${icon}<span>${error}</span>` : nothing}</p>`;
  }
}
