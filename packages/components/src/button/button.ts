import { html, nothing } from "lit";
import { FormElement, oneOf, replayed } from "../shared/form-element";
import { styles } from "./styles";

const variants = ["primary", "secondary", "danger"] as const;
const sizes = ["sm", "md", "lg"] as const;
const types = ["button", "submit", "reset"] as const;

export type ButtonVariant = (typeof variants)[number];
export type ButtonSize = (typeof sizes)[number];
export type ButtonType = (typeof types)[number];

export class KxButton extends FormElement {
  static override styles = styles;

  static override properties = { variant: replayed, size: replayed, type: replayed };

  static override get observedAttributes() {
    return [...super.observedAttributes, "variant", "size", "type"];
  }

  constructor() {
    super();
    this.addEventListener("click", this.#act);
  }

  get variant(): ButtonVariant {
    return oneOf(this.getAttribute("variant"), variants, "secondary");
  }

  set variant(value: ButtonVariant) {
    this.write("variant", value);
  }

  get size(): ButtonSize {
    return oneOf(this.getAttribute("size"), sizes, "md");
  }

  set size(value: ButtonSize) {
    this.write("size", value);
  }

  get type(): ButtonType {
    return oneOf(this.getAttribute("type"), types, "button");
  }

  set type(value: ButtonType) {
    this.write("type", value);
  }

  override render() {
    // Always type="button": a button in here cannot reach a form outside the shadow root.
    return html`<button
      type="button"
      part="button"
      ?disabled=${this.isDisabled}
      title=${this.title || nothing}
      aria-label=${this.outsideName() ?? nothing}
    >
      <slot></slot>
    </button>`;
  }

  // Waits a task, so every listener on the click's path has had the chance to cancel it.
  #act = (event: Event) => {
    setTimeout(() => {
      if (event.defaultPrevented || this.isDisabled) return;
      if (this.type === "submit") this.internals?.form?.requestSubmit();
      if (this.type === "reset") this.internals?.form?.reset();
    });
  };
}
