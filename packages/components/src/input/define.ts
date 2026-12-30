import { KxInput } from "./input";

if (!customElements.get("kx-input")) customElements.define("kx-input", KxInput);

declare global {
  interface HTMLElementTagNameMap {
    "kx-input": KxInput;
  }
}
