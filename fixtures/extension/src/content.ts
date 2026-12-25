import tokens from "@kontexture/tokens/tokens.css";
import panel from "./panel.css";

// Never registered as a custom element, so it works whether or not `customElements` exists here.
const host = document.createElement("kx-fixture-host");
const root = host.attachShadow({ mode: "open" });
root.adoptedStyleSheets = [tokens, panel].map((css) => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  return sheet;
});
root.innerHTML = `
  <section class="panel">
    <h2>Fixture panel</h2>
    <p>Mounted by the content script, inside a shadow root.</p>
    <button type="button">Button</button>
  </section>
`;
document.body.append(host);

// The check reads this from the page. Either answer is a finding for #16.
host.dataset.kxCustomElements = String(Boolean(window.customElements));
