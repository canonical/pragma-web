import { describe, expect, it } from "vitest";
import readDraftOperator from "./readDraftOperator.js";

describe("readDraftOperator", () => {
  it("reads a field's operator, and none for the search", () => {
    expect(
      readDraftOperator({
        kind: "predicate",
        origin: null,
        field: "status",
        operator: "isAny",
        operands: [],
      }),
    ).toBe("isAny");
    expect(
      readDraftOperator({
        kind: "search",
        origin: { id: "q", ref: null },
        text: "web",
      }),
    ).toBeNull();
  });
});
