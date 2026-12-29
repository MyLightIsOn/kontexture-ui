import { html, nothing } from "lit";
import { FormElement, replayed } from "../shared/form-element";
import { styles } from "./styles";

/** What `kx-change` carries. */
export interface TemplateChange {
  pressed: boolean;
}

/** A toggle button. It is the starting point for a new component; see AUTHORING.md. */
export class KxTemplate extends FormElement {
  static override styles = styles;

  // List every public accessor, so a value set before definition is kept.
  static override properties = { pressed: replayed, value: replayed };

  // List every attribute that changes what is rendered or submitted.
  static override get observedAttributes() {
    return [...super.observedAttributes, "pressed", "value"];
  }

  // What a form reset goes back to.
  #initiallyPressed: boolean | undefined;

  constructor() {
    super();
    this.addEventListener("click", this.#toggle);
  }

  // The attribute holds the state, so the getter reads it and the setter writes it at once.
  get pressed(): boolean {
    return this.hasAttribute("pressed");
  }

  set pressed(value: boolean) {
    this.toggleAttribute("pressed", Boolean(value));
  }

  get value(): string {
    return this.getAttribute("value") ?? "on";
  }

  set value(value: string) {
    this.write("value", value);
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#initiallyPressed ??= this.pressed;
    this.#submitValue();
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(name, old, value);
    // At once, not on render, so a form read straight after a change is right.
    this.#submitValue();
  }

  formResetCallback() {
    this.pressed = this.#initiallyPressed ?? false;
  }

  override render() {
    return html`<button
      type="button"
      part="button"
      aria-pressed=${String(this.pressed)}
      ?disabled=${this.isDisabled}
      title=${this.title || nothing}
      aria-label=${this.outsideName() ?? nothing}
    >
      <slot></slot>
    </button>`;
  }

  #submitValue() {
    this.internals?.setFormValue(this.pressed ? this.value : null);
  }

  // Events are for what the user does. Setting a property says nothing, as with a native control.
  #toggle = () => {
    if (this.isDisabled) return;
    this.pressed = !this.pressed;
    this.dispatchEvent(
      new CustomEvent<TemplateChange>("kx-change", {
        detail: { pressed: this.pressed },
        bubbles: true,
        composed: true,
      }),
    );
  };
}
