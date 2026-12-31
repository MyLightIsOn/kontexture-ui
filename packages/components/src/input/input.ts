import { html, nothing, type CSSResultGroup, type PropertyDeclarations } from "lit";
import { live } from "lit/directives/live.js";
import { FormElement, oneOf, replayed } from "../shared/form-element";
import { styles } from "./styles";

const types = ["text", "email", "password", "search", "tel", "url"] as const;
const sizes = ["sm", "md", "lg"] as const;
// The native inputs that stop Enter submitting a form with no submit button, along with this one.
const blocking = [...types, "number", "date", "month", "week", "time"];
blocking.push("datetime-local");

export type InputType = (typeof types)[number];
export type InputSize = (typeof sizes)[number];

/**
 * A text input that is labelled from outside. It sends the native `input` event, and `change` when
 * the user commits a value. As on a native input, the `value` attribute is only where it starts.
 */
export class KxInput extends FormElement {
  static override styles: CSSResultGroup = styles;

  static override properties: PropertyDeclarations = {
    value: replayed,
    defaultValue: replayed,
    type: replayed,
    size: replayed,
    required: replayed,
    readOnly: replayed,
    placeholder: replayed,
    autocomplete: replayed,
  };

  static override get observedAttributes() {
    return [
      ...super.observedAttributes,
      "value",
      "type",
      "size",
      "required",
      "readonly",
      "placeholder",
      "autocomplete",
    ];
  }

  // What was typed, or set as a property. Undefined while the element still follows its attribute.
  // It is never written to an attribute, where page CSS and scripts could read a password.
  #edited: string | undefined;

  get value(): string {
    // Cleaned as a native input cleans it, so what is submitted is what is shown.
    const value = (this.#edited ?? this.defaultValue).replace(/[\r\n]/g, "");
    if (this.type !== "email" && this.type !== "url") return value;
    // ASCII spaces only. `trim()` also takes the wide and non-breaking ones that a user can type.
    return value.replace(/^[\t\f ]+|[\t\f ]+$/g, "");
  }

  // null empties it, as on a native input. undefined is a framework's "not given".
  set value(value: string | null | undefined) {
    this.#edited = value === undefined ? undefined : String(value ?? "");
    this.#sync();
    this.requestUpdate();
  }

  get defaultValue(): string {
    return this.getAttribute("value") ?? "";
  }

  set defaultValue(value: string) {
    this.write("value", value);
  }

  get type(): InputType {
    return oneOf(this.getAttribute("type"), types, "text");
  }

  set type(value: InputType) {
    this.write("type", value);
  }

  get size(): InputSize {
    return oneOf(this.getAttribute("size"), sizes, "md");
  }

  set size(value: InputSize) {
    this.write("size", value);
  }

  get required(): boolean {
    return this.hasAttribute("required");
  }

  set required(value: boolean) {
    this.toggleAttribute("required", Boolean(value));
  }

  get readOnly(): boolean {
    return this.hasAttribute("readonly");
  }

  set readOnly(value: boolean) {
    this.toggleAttribute("readonly", Boolean(value));
  }

  get placeholder(): string {
    return this.getAttribute("placeholder") ?? "";
  }

  set placeholder(value: string) {
    this.write("placeholder", value);
  }

  get autocomplete(): string {
    return this.getAttribute("autocomplete") ?? "";
  }

  set autocomplete(value: string) {
    this.write("autocomplete", value);
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#sync();
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(name, old, value);
    // At once, not on render, so a form read straight after a change is right.
    this.#sync();
  }

  override formDisabledCallback(disabled: boolean) {
    super.formDisabledCallback(disabled);
    this.#sync();
  }

  formResetCallback() {
    this.value = undefined;
  }

  // The browser hands back what was typed, after going back to the page.
  formStateRestoreCallback(state: unknown) {
    if (typeof state === "string") this.value = state;
  }

  override render() {
    return this.renderControl();
  }

  /** The native input. A subclass that renders text around it says how the two are connected. */
  protected renderControl(invalid = false, describedBy = "") {
    // `type` comes before the value, which is cleaned according to it.
    return html`<input
      id="control"
      part="input"
      type=${this.type}
      .value=${live(this.value)}
      placeholder=${this.placeholder || nothing}
      autocomplete=${this.autocomplete || nothing}
      ?required=${this.required}
      ?readonly=${this.readOnly}
      ?disabled=${this.isDisabled}
      title=${this.title || nothing}
      aria-label=${this.outsideName() ?? nothing}
      aria-invalid=${invalid ? "true" : nothing}
      aria-describedby=${describedBy || nothing}
      @input=${this.#input}
      @change=${this.#change}
      @keydown=${this.#keydown}
    />`;
  }

  // Gives the form the value, and the inner input's verdict on it.
  #sync() {
    // The second argument is what the browser may save and restore. A native password is not saved.
    this.internals?.setFormValue(this.value, this.type === "password" ? null : this.value);
    const input = this.renderRoot?.querySelector("input");
    if (!input) return;
    // The next render does this too, but a form may ask before then.
    input.type = this.type;
    input.required = this.required;
    input.readOnly = this.readOnly;
    input.disabled = this.isDisabled;
    if (input.value !== this.value) input.value = this.value;
    const { valueMissing, typeMismatch } = input.validity;
    this.internals?.setValidity({ valueMissing, typeMismatch }, input.validationMessage, input);
  }

  // The native `input` event leaves the shadow root by itself, after this has run.
  #input(event: Event) {
    this.value = (event.target as HTMLInputElement).value;
  }

  // `change` does not leave a shadow root, so it is sent again from here.
  #change() {
    this.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // Waits a task, so every listener on the key's path has had the chance to cancel it.
  #keydown(event: KeyboardEvent) {
    // Safari reports the Enter that confirms composed text only by its old key code.
    if (event.key !== "Enter" || event.isComposing || event.keyCode === 229) return;
    setTimeout(() => {
      if (!event.defaultPrevented && !this.isDisabled) this.#submit();
    });
  }

  // What Enter does in a native text field, which the one in here cannot do for itself.
  #submit() {
    const form = this.internals?.form;
    if (!form) return;
    const controls = [...form.elements] as (HTMLElement & { type?: string })[];
    const button = controls.find((control) => control.type === "submit");
    if (button) return button.click();
    const fields = controls.filter(
      (control) =>
        control instanceof KxInput ||
        (control instanceof HTMLInputElement && blocking.includes(control.type)),
    );
    if (fields.length <= 1) form.requestSubmit();
  }
}
