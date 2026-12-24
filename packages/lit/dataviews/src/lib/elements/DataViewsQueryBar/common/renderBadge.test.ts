import { describe, expect, it } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderBadge from "./renderBadge.js";

describe("renderBadge", () => {
  it("shows the count, hidden from assistive technology, with its words as a title", () => {
    const badge = drawTemplate(renderBadge(2, "2 applied")).firstElementChild;

    expect(badge?.className).toBe("ds badge");
    expect(badge?.textContent?.trim()).toBe("2");
    expect(badge?.getAttribute("title")).toBe("2 applied");
    expect(badge?.getAttribute("aria-hidden")).toBe("true");
  });
});
