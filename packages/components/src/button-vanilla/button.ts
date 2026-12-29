import { styles } from "./styles";

const variants = ["primary", "secondary", "danger"] as const;
const sizes = ["sm", "md", "lg"] as const;
const types = ["button", "submit", "reset"] as const;

export type ButtonVariant = (typeof variants)[number];
export type ButtonSize = (typeof sizes)[number];
export type ButtonType = (typeof types)[number];

let sheet: CSSStyleSheet | undefined;

function sharedSheet() {
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(styles);
  }
  return sheet;
}

function textOf(elements: Element[]) {
  return elements.map((element) => element.textContent?.trim()).join(" ") || null;
}

export class KxButton extends HTMLElement {
  static formAssociated = true;
  static observedAttributes = ["disabled", "aria-label", "aria-labelledby", "title"];

  #button: HTMLButtonElement;
  #internals: ElementInternals | undefined;
  #disabledByForm = false;
  // Watches the elements that name the button, which are outside its shadow root.
  #nameSources = new MutationObserver(() => this.#sync());

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.adoptedStyleSheets = [sharedSheet()];
    // Always type="button": a button in here cannot reach a form outside the shadow root.
    root.innerHTML = `<button type="button" part="button"><slot></slot></button>`;
    this.#button = root.querySelector("button")!;
    try {
      // The method exists under the custom elements polyfill too, and throws.
      this.#internals = this.attachInternals();
    } catch {
      this.#internals = undefined;
    }
    this.addEventListener("click", this.#act);
    this.addEventListener("focus", () => this.#sync());
  }

  connectedCallback() {
    for (const name of ["variant", "size", "type", "disabled"] as const) this.#upgrade(name);
    // An outside label can only be read once the element is in the document.
    this.#sync();
    // And once more, for a label or a labelling element that is added straight after it.
    setTimeout(() => this.#sync());
  }

  disconnectedCallback() {
    this.#nameSources.disconnect();
  }

  attributeChangedCallback() {
    this.#sync();
  }

  formDisabledCallback(disabled: boolean) {
    this.#disabledByForm = disabled;
    this.#sync();
  }

  override click() {
    if (!this.#isDisabled()) super.click();
  }

  get variant(): ButtonVariant {
    return this.#oneOf("variant", variants, "secondary");
  }

  set variant(value: ButtonVariant) {
    this.#reflect("variant", value);
  }

  get size(): ButtonSize {
    return this.#oneOf("size", sizes, "md");
  }

  set size(value: ButtonSize) {
    this.#reflect("size", value);
  }

  get type(): ButtonType {
    return this.#oneOf("type", types, "button");
  }

  set type(value: ButtonType) {
    this.#reflect("type", value);
  }

  get disabled(): boolean {
    return this.hasAttribute("disabled");
  }

  set disabled(value: boolean) {
    this.toggleAttribute("disabled", value);
  }

  // Frameworks set undefined to mean "not given".
  #reflect(name: string, value: string | null | undefined) {
    if (value == null) this.removeAttribute(name);
    else this.setAttribute(name, value);
  }

  #oneOf<T extends string>(name: string, allowed: readonly T[], fallback: T): T {
    const value = this.getAttribute(name);
    return allowed.find((item) => item === value) ?? fallback;
  }

  // A property set before the element was defined sits on the instance and hides the accessor.
  #upgrade<K extends "variant" | "size" | "type" | "disabled">(name: K) {
    if (!Object.hasOwn(this, name)) return;
    const value = this[name];
    delete (this as Partial<this>)[name];
    (this as KxButton)[name] = value;
  }

  #isDisabled() {
    return this.disabled || this.#disabledByForm;
  }

  #sync() {
    this.#button.disabled = this.#isDisabled();
    this.#button.title = this.title;
    this.#button.ariaLabel = this.#name();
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
