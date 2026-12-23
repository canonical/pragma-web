import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import findStandingDraft from "./findStandingDraft.js";
import isSameClause from "./isSameClause.js";

describe("isSameClause", () => {
  const { readDraft } = createQueryBarParts("name__contains=a");
  const applied = readDraft();
  const draft = { ...applied, origin: null };

  it("tells clauses by their chip, whatever they hold now", () => {
    expect(isSameClause(applied, { ...applied, operands: ["b"] })).toBe(true);
    expect(isSameClause(draft, { ...draft, field: "status" })).toBe(true);
    expect(isSameClause(applied, draft)).toBe(false);
  });

  it("tells the bounds of one range apart", () => {
    const { scope } = createQueryBarParts("cores__gte=1&cores__lte=3");
    const find = (operator: "gte" | "lte", operand: number) => {
      const found = findStandingDraft(scope.group.state.get(), {
        field: "cores",
        operator,
        operands: [operand],
      });
      if (found === undefined) throw new Error("the bound stands");
      return found;
    };
    expect(isSameClause(find("gte", 1), find("lte", 3))).toBe(false);
  });
});
