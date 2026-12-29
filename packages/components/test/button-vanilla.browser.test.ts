import { KxButton } from "../src/button-vanilla/button";
import { styles } from "../src/button-vanilla/styles";
import { describeButton } from "./button.contract";

// The reference build. It is not exported, so only this test registers it.
customElements.define("kx-button-vanilla", KxButton);

describeButton("kx-button-vanilla", styles);
