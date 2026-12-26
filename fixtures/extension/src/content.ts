import { nativeRegistry } from "./spike/native-registry";
// Next, before anything that loads Lit: Lit binds `HTMLElement` when it is evaluated.
import "@webcomponents/custom-elements";
import tokens from "@kontexture/tokens/tokens.css";
import { mountOverlay } from "./spike/mount";
import { measureUserFontSize, scaleRem } from "./spike/scale";

// Never registered as a custom element, so it is a plain host on either surface.
const host = document.createElement("kx-fixture-host");
// The check reads this from the page.
host.dataset.kxCustomElements = String(nativeRegistry);
document.body.append(host);
mountOverlay(host, scaleRem(tokens), nativeRegistry ? "native" : "polyfill");
const size = measureUserFontSize(host.shadowRoot!);
host.style.setProperty("--kx-rem", `${size}px`, "important");
