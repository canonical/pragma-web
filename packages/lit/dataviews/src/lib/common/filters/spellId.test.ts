import { describe, expect, it } from "vitest";
import spellId from "./spellId.js";

describe("spellId", () => {
  it("spells one id reference from a control's id, whatever it holds", () => {
    expect(spellId("filters", "name contains:0", "feedback")).toBe(
      "filters-name%20contains%3A0-feedback",
    );
  });
});
