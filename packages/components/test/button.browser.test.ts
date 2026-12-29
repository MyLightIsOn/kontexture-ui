import { expect, it } from "vitest";
import "../src/button/define";
import { describeButton } from "./button.contract";

describeButton("kx-button");

it("can be registered twice", async () => {
  await expect(import("../src/button/define?again")).resolves.toBeDefined();
});
