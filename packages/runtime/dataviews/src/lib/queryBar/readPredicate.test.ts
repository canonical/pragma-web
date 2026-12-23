import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import readPredicate from "./readPredicate.js";

describe("readPredicate", () => {
  const draft = createQueryBarParts("name__contains=a").readDraft();

  it("reads what a complete clause asks", () => {
    expect(readPredicate(draft)).toEqual({
      field: "name",
      operator: "contains",
      operands: ["a"],
    });
  });

  it("throws before an operator is chosen", () => {
    expect(() => readPredicate({ ...draft, operator: null })).toThrow(
      "has an operator",
    );
  });
});
