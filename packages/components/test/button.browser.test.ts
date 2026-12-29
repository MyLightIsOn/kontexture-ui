import { expect, it } from "vitest";
import "../src/button/define";
import { styles } from "../src/button/styles";
import { describeButton } from "./button.contract";

describeButton("kx-button", styles.cssText);

it("can be registered twice", async () => {
  await expect(import("../src/button/define?again")).resolves.toBeDefined();
});
