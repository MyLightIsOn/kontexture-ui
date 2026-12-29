import { LitElement, type PropertyDeclarations } from "lit";

/**
 * Lists a public accessor without replacing it, so that Lit replays a value set before the element
 * was defined through its setter.
 */
export const replayed = { attribute: false, noAccessor: true } as const;

/** Reads an attribute that takes one of a few values. Anything else is the default. */
export function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

function textOf(elements: Element[]) {
  return elements.map((element) => element.textContent?.trim()).join(" ") || null;
}

/**
 * The base for a control that takes part in forms and renders a native control in its shadow root.
 * It handles what a native control gets from the browser and a custom element does not.
 */
export class FormElement extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  // A subclass lists its own accessors the same way. Lit merges the lists.
  static override properties: PropertyDeclarations = { disabled: replayed, name: replayed };

  // Lit is told to render when these change. A subclass adds its own to `super.observedAttributes`.
  static override get observedAttributes() {
    return [
      ...super.observedAttributes,
      "disabled",
      "aria-label",
      "aria-labelledby",
      // A native property already, so it is only watched.
      "title",
    ];
  }

  /** Undefined under the custom elements polyfill, where there is no form association. */
  protected readonly internals: ElementInternals | undefined;
  #disabledByForm = false;
  // Watches the elements that name the control, which are outside its shadow root.
  #nameSources = new MutationObserver(() => this.requestUpdate());

  constructor() {
    super();
    try {
      // The method exists under the polyfill too, and throws.
      this.internals = this.attachInternals();
    } catch {
      this.internals = undefined;
    }
    this.addEventListener("focus", () => this.requestUpdate());
  }

  override connectedCallback() {
    super.connectedCallback();
    // Render now, not a moment later, so the element has its size and any property set before it was
    // defined as soon as it is in the page.
    this.requestUpdate();
    this.performUpdate();
    // And once more, for a label or a labelling element that is added straight after it.
    setTimeout(() => this.requestUpdate());
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#nameSources.disconnect();
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(name, old, value);
    this.requestUpdate();
  }

  formDisabledCallback(disabled: boolean) {
    this.#disabledByForm = disabled;
    this.requestUpdate();
  }

  override click() {
    if (!this.isDisabled) super.click();
  }

  // Renders first if a change is waiting, so there is an enabled control to take the focus.
  override focus(options?: FocusOptions) {
    if (this.isConnected && this.isUpdatePending) this.performUpdate();
    super.focus(options);
  }

  // The form reads the attribute, so a name set as a property has to reach it.
  get name(): string {
    return this.getAttribute("name") ?? "";
  }

  set name(value: string) {
    this.write("name", value);
  }

  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }

  set disabled(value: boolean) {
    this.toggleAttribute("disabled", Boolean(value));
  }

  /** Disabled by its own attribute or by a fieldset around it. */
  protected get isDisabled() {
    return this.disabled || this.#disabledByForm;
  }

  /** Writes a string property to its attribute. Frameworks set undefined to mean "not given". */
  protected write(name: string, value: string | null | undefined) {
    if (value == null) this.removeAttribute(name);
    else this.setAttribute(name, value);
  }

  /**
   * The name to copy to the inner control. Labels and labelling elements point at this element, not
   * the control inside it. The order matches a native control: aria-labelledby, aria-label, then
   * <label>. Call it from `render()`, so that changes to those elements are followed.
   */
  protected outsideName() {
    const root = this.getRootNode() as Document | ShadowRoot;
    const ids = this.getAttribute("aria-labelledby")?.split(/\s+/) ?? [];
    const labelledBy = ids.flatMap((id) => root.getElementById?.(id) ?? []);
    const labels = [...(this.internals?.labels ?? [])] as Element[];
    this.#watch([...labelledBy, ...labels]);
    return textOf(labelledBy) ?? this.getAttribute("aria-label") ?? textOf(labels);
  }

  #watch(sources: Element[]) {
    this.#nameSources.disconnect();
    for (const source of sources) {
      this.#nameSources.observe(source, { subtree: true, childList: true, characterData: true });
      // Removal shows up on the parent.
      if (source.parentNode) this.#nameSources.observe(source.parentNode, { childList: true });
    }
  }
}
