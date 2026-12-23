import { describe, expect, it } from "vitest";
import spellConjunct from "./spellConjunct.js";

describe("spellConjunct", () => {
  it("spells the field, the operator and every value", () => {
    expect(
      spellConjunct({
        field: "status",
        operator: "isAny",
        operands: ["deployed", "ready"],
      }),
    ).toBe("status isAny deployed,ready");
  });
});
