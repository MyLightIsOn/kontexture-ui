import { css, html, LitElement } from "lit";

export interface MenuItem {
  value: string;
  label: string;
}

export class KxMenu extends LitElement {
  static override properties = {
    label: { type: String },
    items: { attribute: false },
    open: { state: true },
  };
  static override styles = css`
    button {
      font: inherit;
      color: inherit;
      border-radius: var(--kx-radius-control);
      height: var(--kx-size-control-height-md);
      padding: 0 var(--kx-space-control-inset-inline);
    }

    button:focus-visible {
      outline: var(--kx-focus-ring-width) solid var(--kx-color-border-focus);
      outline-offset: var(--kx-focus-ring-offset);
    }

    .trigger {
      background: var(--kx-color-action-secondary-background-default);
      border: var(--kx-border-width-default) solid var(--kx-color-action-secondary-border-default);
    }

    [role="menu"] {
      position: fixed;
      inset: auto;
      margin: 0;
      padding: var(--kx-space-stack-tight);
      color: var(--kx-color-text-primary);
      background: var(--kx-color-surface-raised);
      border: var(--kx-border-width-default) solid var(--kx-color-border-subtle);
      border-radius: var(--kx-radius-panel);
      box-shadow: var(--kx-shadow-floating);
    }

    [role="menuitem"] {
      display: block;
      width: 100%;
      text-align: start;
      background: transparent;
      border: 0;
    }
  `;

  declare label: string;
  declare items: MenuItem[];
  declare open: boolean;

  constructor() {
    super();
    this.label = "";
    this.items = [];
    this.open = false;
  }

  override render() {
    return html`
      <button
        class="trigger"
        type="button"
        popovertarget="surface"
        aria-haspopup="menu"
        aria-expanded=${this.open}
      >
        ${this.label}
      </button>
      <div id="surface" popover="auto" role="menu" @toggle=${this.#toggled} @keydown=${this.#key}>
        ${this.items.map(
          (item) => html`
            <button type="button" role="menuitem" tabindex="-1" @click=${() => this.#select(item)}>
              ${item.label}
            </button>
          `,
        )}
      </div>
    `;
  }

  get #surface() {
    return this.renderRoot.querySelector<HTMLElement>("[role=menu]")!;
  }

  get #trigger() {
    return this.renderRoot.querySelector<HTMLButtonElement>(".trigger")!;
  }

  get #menuItems() {
    return [...this.renderRoot.querySelectorAll<HTMLElement>("[role=menuitem]")];
  }

  #toggled = (event: ToggleEvent) => {
    this.open = event.newState === "open";
    if (!this.open) return;
    this.#place();
    this.#menuItems[0]?.focus();
  };

  // Below the trigger, or above it when there is no room below.
  #place() {
    const trigger = this.#trigger.getBoundingClientRect();
    const surface = this.#surface;
    const below = trigger.bottom + surface.offsetHeight <= window.innerHeight;
    const top = below ? trigger.bottom : Math.max(0, trigger.top - surface.offsetHeight);
    surface.style.top = `${top}px`;
    surface.style.left = `${trigger.left}px`;
  }

  #close() {
    this.#trigger.focus();
    this.#surface.hidePopover();
  }

  #key = (event: KeyboardEvent) => {
    // Tab leaves from the trigger, so the browser moves on from there.
    if (event.key === "Tab") return this.#close();
    const items = this.#menuItems;
    const current = items.indexOf(event.target as HTMLElement);
    const next: Record<string, number> = {
      ArrowDown: (current + 1) % items.length,
      ArrowUp: (current - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    };
    if (event.key === "Escape") this.#close();
    else if (event.key in next) items[next[event.key]!]!.focus();
    else return;
    event.preventDefault();
  };

  #select(item: MenuItem) {
    this.#close();
    this.dispatchEvent(
      new CustomEvent("kx-select", {
        detail: { value: item.value },
        bubbles: true,
        composed: true,
      }),
    );
  }
}
