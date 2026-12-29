import { KxButton } from "./button";

if (!customElements.get("kx-button")) customElements.define("kx-button", KxButton);

declare global {
  interface HTMLElementTagNameMap {
    "kx-button": KxButton;
  }
}
