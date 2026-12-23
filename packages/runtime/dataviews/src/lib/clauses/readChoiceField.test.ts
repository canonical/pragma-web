import { describe, expect, it } from "vitest";
import readChoiceField from "./readChoiceField.js";

describe("readChoiceField", () => {
  it("reads a field choice's field, and none for another choice", () => {
    expect(readChoiceField({ kind: "field", field: "status" })).toBe("status");
    expect(readChoiceField({ kind: "value", operand: "failed" })).toBeNull();
  });
});
