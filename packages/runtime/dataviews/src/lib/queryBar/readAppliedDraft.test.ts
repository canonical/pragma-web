import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import readAppliedDraft from "./readAppliedDraft.js";

describe("readAppliedDraft", () => {
  it("reads a filter with what it held, and the search by its text", () => {
    const { listClauses } = createQueryBarParts("name__contains=a&q=al");
    const drafts = listClauses().flatMap((clause) =>
      clause.kind === "predicate" || clause.kind === "search"
        ? [readAppliedDraft(clause)]
        : [],
    );
    expect(drafts).toMatchObject([
      {
        kind: "predicate",
        origin: {
          id: "name__contains__0",
          ref: { field: "name", operator: "contains", nth: 0 },
          held: { operands: ["a"] },
        },
        operands: ["a"],
      },
      { kind: "search", origin: { ref: null }, text: "al" },
    ]);
  });
});
