import { describe, expect, it } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderFeedback from "./renderFeedback.js";

describe("renderFeedback", () => {
  it("is a status region that is there while it says nothing", () => {
    const empty = drawTemplate(renderFeedback("why", null)).firstElementChild;
    const said = drawTemplate(renderFeedback("why", "Refused."));

    expect(empty?.getAttribute("role")).toBe("status");
    expect(empty?.id).toBe("why");
    expect(empty?.textContent).toBe("");
    expect(said.textContent).toBe("Refused.");
  });
});
