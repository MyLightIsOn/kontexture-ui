import { html, LitElement } from "lit";
import { controlStyles } from "./control-styles";

/** Labelled from outside, so it has to be a form-associated custom element. */
export class KxTextInput extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = controlStyles;

  #internals: ElementInternals | undefined;

  constructor() {
    super();
    try {
      // The method exists under the polyfill too, and throws.
      this.#internals = this.attachInternals();
    } catch {
      this.#internals = undefined;
    }
  }

  override connectedCallback() {
    super.connectedCallback();
    this.dataset.kxFormAssociated = String(Boolean(this.#internals));
  }

  override render() {
    return html`<input @focus=${this.#name} @input=${this.#input} />`;
  }

  override firstUpdated() {
    this.#name();
  }

  // An outside label names this element, not the input inside it, so the text is copied across.
  #name = () => {
    const labels = [...(this.#internals?.labels ?? [])];
    const input = this.renderRoot.querySelector("input")!;
    input.ariaLabel = labels.map((label) => label.textContent?.trim()).join(" ") || null;
  };

  #input = (event: Event) => {
    this.#internals?.setFormValue((event.target as HTMLInputElement).value);
  };
}
