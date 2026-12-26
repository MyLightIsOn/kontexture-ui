import { html, render } from "lit";
import { defineElements } from "./elements";
import reset from "./reset.css";

const items = [
  { value: "inspect", label: "Inspect" },
  { value: "copy", label: "Copy" },
  { value: "dismiss", label: "Dismiss" },
];

/** Both surfaces mount the same markup. Only the registry and the tokens differ. */
export function mountOverlay(
  host: HTMLElement,
  tokensCss: string,
  registry: "native" | "polyfill",
) {
  const root = host.attachShadow({ mode: "open" });
  root.adoptedStyleSheets = [tokensCss, reset].map((css) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    return sheet;
  });
  defineElements();
  const wrapper = document.createElement("div");
  wrapper.className = "kx-root";
  root.append(wrapper);
  render(
    html`<kx-panel heading="Spike panel">
      <p>Mounted inside a shadow root.</p>
      <kx-menu
        label="Actions"
        .items=${items}
        @kx-select=${(event: CustomEvent<{ value: string }>) => {
          host.dataset.kxSelected = event.detail.value;
        }}
      ></kx-menu>
    </kx-panel>`,
    wrapper,
  );
  host.dataset.kxRegistry = registry;
  host.dataset.kxReady = "true";
}
