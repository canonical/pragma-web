import { describe, expect, it } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderConditionMark from "./renderConditionMark.js";

describe("renderConditionMark", () => {
  it("marks the condition, hidden from assistive technology", () => {
    const mark = drawTemplate(
      renderConditionMark("exclusion"),
    ).firstElementChild;

    expect(mark?.className).toBe("ds condition-mark mark");
    expect(mark?.getAttribute("data-condition")).toBe("exclusion");
    expect(mark?.getAttribute("aria-hidden")).toBe("true");
  });
});
