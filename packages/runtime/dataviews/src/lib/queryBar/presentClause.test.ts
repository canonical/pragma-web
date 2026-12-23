import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import presentClause from "./presentClause.js";

describe("presentClause", () => {
  it("presents each clause by its kind, with its link", () => {
    const { scope, listClauses } = createQueryBarParts(
      "status=failed&cores__gte=1&cores__lte=3&q=al&name__isAny=x",
    );
    const words = scope.readWords();
    const presented = listClauses().map((clause) =>
      presentClause(clause, null, "/without", words),
    );
    expect(presented.map(({ kind }) => kind).sort()).toEqual([
      "filter",
      "range",
      "refused",
      "search",
    ]);
    expect(new Set(presented.map(({ removeHref }) => removeHref))).toEqual(
      new Set(["/without"]),
    );
    expect(presented.find(({ kind }) => kind === "search")).toMatchObject({
      label: "Search for al",
      parts: [{ id: "search:search", shown: "al" }],
      entry: null,
    });
  });
});
