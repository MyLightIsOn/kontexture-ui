import { KxTemplate } from "./element";

if (!customElements.get("kx-template")) customElements.define("kx-template", KxTemplate);

declare global {
  interface HTMLElementTagNameMap {
    "kx-template": KxTemplate;
  }
}
