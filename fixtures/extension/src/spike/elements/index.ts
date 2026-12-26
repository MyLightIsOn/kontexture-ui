import { KxMenu } from "./menu";
import { KxPanel } from "./panel";

const elements = { "kx-menu": KxMenu, "kx-panel": KxPanel };

export function defineElements(): void {
  for (const [name, element] of Object.entries(elements)) {
    if (!customElements.get(name)) customElements.define(name, element);
  }
}
