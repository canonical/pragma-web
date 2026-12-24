import { html } from "lit";
import { describe, expect, it } from "vitest";
import { drawPage } from "../../../../testing/index.js";
import renderFlag from "./renderFlag.js";

describe("renderFlag", () => {
  it("sets a control's property, whatever the reader did to it since", () => {
    const draw = (on: boolean) =>
      html`<input type="checkbox" .checked=${renderFlag(on)} />`;
    const page = drawPage(draw(false));
    const box = page.querySelector("input");
    if (box === null) throw new Error("expected the checkbox");

    box.checked = true;
    drawPage(draw(false));
    expect(drawPage(draw(true)).querySelector("input")?.checked).toBe(true);
    expect(drawPage(draw(false)).querySelector("input")?.checked).toBe(false);
  });
});
