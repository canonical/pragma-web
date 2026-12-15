import { describe, expect, it } from "vitest";
import readPredicateDraft from "./readPredicateDraft.js";

describe("readPredicateDraft", () => {
  it("keeps a field's clause and drops the search's draft and none", () => {
    const predicate = {
      kind: "predicate",
      origin: null,
      field: "status",
      operator: null,
      operands: [],
    } as const;
    expect(readPredicateDraft(predicate)).toBe(predicate);
    expect(
      readPredicateDraft({
        kind: "search",
        origin: { id: "q", ref: null },
        text: "web",
      }),
    ).toBeNull();
    expect(readPredicateDraft(null)).toBeNull();
    expect(readPredicateDraft(undefined)).toBeNull();
  });
});
