import tokens from "@kontexture/tokens/tokens.css";
import { mountOverlay } from "./spike/mount";

// An ordinary page script, as a web app would load the components.
const host = document.createElement("kx-fixture-host");
document.body.append(host);
mountOverlay(host, tokens, "native");
