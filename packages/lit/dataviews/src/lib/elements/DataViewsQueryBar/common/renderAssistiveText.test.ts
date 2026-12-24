import { describe, expect, it } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderAssistiveText from "./renderAssistiveText.js";

describe("renderAssistiveText", () => {
  it("draws the text under the class that clips it away", () => {
    const text = drawTemplate(renderAssistiveText(", 2 applied"));

    expect(text.firstElementChild?.className).toBe("ds assistive-text");
    expect(text.textContent).toBe(", 2 applied");
  });
});
