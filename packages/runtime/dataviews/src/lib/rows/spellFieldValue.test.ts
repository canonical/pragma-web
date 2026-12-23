import { describe, expect, it } from "vitest";
import type { PredicateOperand } from "../query/index.js";
import spellFieldValue from "./spellFieldValue.js";

const names = {
  readOptionLabel: (field: string, value: PredicateOperand) =>
    `${field}/${value}`,
};

describe("spellFieldValue", () => {
  it("spells text and numbers by their option's label", () => {
    expect(spellFieldValue("status", "failed", names)).toBe("status/failed");
    expect(spellFieldValue("cores", 0, names)).toBe("cores/0");
  });

  it("spells another primitive as itself", () => {
    expect(spellFieldValue("isOwned", false, names)).toBe("false");
    expect(spellFieldValue("bytes", 12n, names)).toBe("12");
  });

  it("answers null for what text cannot show", () => {
    for (const value of [null, undefined, {}, ["a"], Symbol("a")]) {
      expect(spellFieldValue("status", value, names)).toBeNull();
    }
  });
});
