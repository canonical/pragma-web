import { render } from "lit";
import { describe, expect, it } from "vitest";
import renderSubmit from "./renderSubmit.js";

describe("renderSubmit", () => {
  it("draws a secondary submit button of the class a form's sheet hides", () => {
    const container = document.createElement("form");

    render(renderSubmit("Apply"), container);

    const button = container.querySelector("button");
    expect(button?.type).toBe("submit");
    expect(button?.className).toBe("ds button secondary submit");
    expect(button?.textContent).toBe("Apply");
  });
});
