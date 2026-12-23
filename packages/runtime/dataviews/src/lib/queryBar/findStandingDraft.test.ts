import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import type { PredicateOperator } from "../query/index.js";
import findStandingDraft from "./findStandingDraft.js";

describe("findStandingDraft", () => {
  const { scope } = createQueryBarParts(
    "status=failed&cores__gte=1&cores__lte=3",
  );
  const find = (operator: PredicateOperator, operands: readonly number[]) =>
    findStandingDraft(scope.group.state.get(), {
      field: "cores",
      operator,
      operands,
    });

  it("finds the bounds of a range one by one", () => {
    expect(find("gte", [1])).toMatchObject({ operator: "gte", operands: [1] });
    expect(find("lte", [3])).toMatchObject({ operator: "lte", operands: [3] });
  });

  it("finds nothing the query does not hold", () => {
    expect(find("gte", [2])).toBeUndefined();
    expect(find("lte", [2])).toBeUndefined();
  });

  it("finds a clause that stands on its own", () => {
    expect(
      findStandingDraft(scope.group.state.get(), {
        field: "status",
        operator: "isAny",
        operands: ["failed"],
      })?.origin?.id,
    ).toBe("status__isAny__0");
  });
});
