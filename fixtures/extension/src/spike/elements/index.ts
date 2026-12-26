import { KxField } from "./field";
import { KxMenu } from "./menu";
import { KxPanel } from "./panel";
import { KxTextInput } from "./text-input";

const elements = {
  "kx-field": KxField,
  "kx-menu": KxMenu,
  "kx-panel": KxPanel,
  "kx-text-input": KxTextInput,
};

export function defineElements(): void {
  for (const [name, element] of Object.entries(elements)) {
    if (!customElements.get(name)) customElements.define(name, element);
  }
}
