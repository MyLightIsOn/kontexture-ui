import { describe, expect, it } from "vitest";
import { expectNoViolations, findViolations } from "./a11y";

describe("accessibility helper", () => {
  it("reports an unnamed button in both themes", async () => {
    const found = await findViolations("<button></button>");
    expect(found.map((v) => [v.theme, v.rule])).toEqual([
      ["light", "button-name"],
      ["dark", "button-name"],
    ]);
  });

  it("reaches into open shadow roots", async () => {
    customElements.define(
      "x-unnamed",
      class extends HTMLElement {
        connectedCallback() {
          this.attachShadow({ mode: "open" }).innerHTML = "<button></button>";
        }
      },
    );
    const found = await findViolations("<x-unnamed></x-unnamed>");
    expect(found.map((v) => v.rule)).toContain("button-name");
  });

  it("really switches theme", async () => {
    const found = await findViolations('<p style="color: #000">Text</p>');
    expect(found.map((v) => [v.theme, v.rule])).toEqual([["dark", "color-contrast"]]);
  });

  it("throws with the theme, rule and element", async () => {
    await expect(expectNoViolations("<button></button>")).rejects.toThrow(
      /light button-name button/,
    );
  });
});
