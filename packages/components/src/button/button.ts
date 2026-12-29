import { html, LitElement, nothing } from "lit";
import { styles } from "./styles";

const variants = ["primary", "secondary", "danger"] as const;
const sizes = ["sm", "md", "lg"] as const;
const types = ["button", "submit", "reset"] as const;

export type ButtonVariant = (typeof variants)[number];
export type ButtonSize = (typeof sizes)[number];
export type ButtonType = (typeof types)[number];

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

function textOf(elements: Element[]) {
  return elements.map((element) => element.textContent?.trim()).join(" ") || null;
}

// Lists a public accessor without replacing it, so that Lit replays a value set before the element
// was defined through its setter.
const replayed = { attribute: false, noAccessor: true } as const;

export class KxButton extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = styles;

  // The attributes hold the state. The setters write them at once, as a native element does, so a
  // clone keeps them and nothing waits for a render. Lit is only told to render again.
  static override properties = {
    variant: replayed,
    size: replayed,
    type: replayed,
    disabled: replayed,
  };

  static override get observedAttributes() {
    return [
      ...super.observedAttributes,
      "variant",
      "size",
      "type",
      "disabled",
      "aria-label",
      "aria-labelledby",
      "title",
    ];
  }

  #internals: ElementInternals | undefined;
  #disabledByForm = false;
  // Watches the elements that name the button, which are outside its shadow root.
  #nameSources = new MutationObserver(() => this.requestUpdate());

  constructor() {
    super();
    try {
      // The method exists under the custom elements polyfill too, and throws.
      this.#internals = this.attachInternals();
    } catch {
      this.#internals = undefined;
    }
    this.addEventListener("click", this.#act);
    this.addEventListener("focus", () => this.requestUpdate());
  }

  override connectedCallback() {
    super.connectedCallback();
    // Render now, not a moment later, so the button has its size and any property set before it was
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
    if (!this.#isDisabled()) super.click();
  }

  // Renders first if a change is waiting, so there is an enabled button to take the focus.
  override focus(options?: FocusOptions) {
    if (this.isConnected && this.isUpdatePending) this.performUpdate();
    super.focus(options);
  }

  get variant(): ButtonVariant {
    return oneOf(this.getAttribute("variant"), variants, "secondary");
  }

  set variant(value: ButtonVariant) {
    this.#write("variant", value);
  }

  get size(): ButtonSize {
    return oneOf(this.getAttribute("size"), sizes, "md");
  }

  set size(value: ButtonSize) {
    this.#write("size", value);
  }

  get type(): ButtonType {
    return oneOf(this.getAttribute("type"), types, "button");
  }

  set type(value: ButtonType) {
    this.#write("type", value);
  }

  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }

  set disabled(value: boolean) {
    this.toggleAttribute("disabled", Boolean(value));
  }

  // Frameworks set undefined to mean "not given".
  #write(name: string, value: string | null | undefined) {
    if (value == null) this.removeAttribute(name);
    else this.setAttribute(name, value);
  }

  override render() {
    // Always type="button": a button in here cannot reach a form outside the shadow root.
    return html`<button
      type="button"
      part="button"
      ?disabled=${this.#isDisabled()}
      title=${this.title || nothing}
      aria-label=${this.#name() ?? nothing}
    >
      <slot></slot>
    </button>`;
  }

  #isDisabled() {
    return this.disabled || this.#disabledByForm;
  }

  // Labels and labelling elements point at this element, not the button inside it, so their text is
  // copied across. The order matches a native button: aria-labelledby, aria-label, then <label>.
  #name() {
    const root = this.getRootNode() as Document | ShadowRoot;
    const ids = this.getAttribute("aria-labelledby")?.split(/\s+/) ?? [];
    const labelledBy = ids.flatMap((id) => root.getElementById?.(id) ?? []);
    const labels = [...(this.#internals?.labels ?? [])] as Element[];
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

  // Waits a task, so every listener on the click's path has had the chance to cancel it.
  #act = (event: Event) => {
    setTimeout(() => {
      if (event.defaultPrevented || this.#isDisabled()) return;
      if (this.type === "submit") this.#internals?.form?.requestSubmit();
      if (this.type === "reset") this.#internals?.form?.reset();
    });
  };
}
