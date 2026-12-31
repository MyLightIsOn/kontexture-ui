import { KxField } from "./field";

if (!customElements.get("kx-field")) customElements.define("kx-field", KxField);

declare global {
  interface HTMLElementTagNameMap {
    "kx-field": KxField;
  }
}
