import { html, render } from "lit";
import { describe, expect, it } from "vitest";
import renderValue from "./renderValue.js";

describe("renderValue", () => {
  it("writes the value over what the reader typed since the last drawing", () => {
    const container = document.createElement("div");
    const draw = (value: string) =>
      render(html`<input .value=${renderValue(value)} />`, container);
    draw("applied");
    const input = container.querySelector("input");
    if (input === null) throw new Error("expected the input");

    input.value = "typed";
    draw("applied");

    expect(input.value).toBe("applied");
  });
});
