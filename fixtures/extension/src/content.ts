import { nativeRegistry } from "./spike/native-registry";
// Next, before anything that loads Lit: Lit binds `HTMLElement` when it is evaluated.
import "@webcomponents/custom-elements";
import tokens from "@kontexture/tokens/tokens.css";
import { mountOverlay } from "./spike/mount";

// Never registered as a custom element, so it is a plain host on either surface.
const host = document.createElement("kx-fixture-host");
// The check reads this from the page.
host.dataset.kxCustomElements = String(nativeRegistry);
document.body.append(host);
mountOverlay(host, tokens, nativeRegistry ? "native" : "polyfill");
