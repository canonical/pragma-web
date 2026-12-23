import { describe, expect, it } from "vitest";
import reduceFilterWalk from "./reduceFilterWalk.js";
import type { FilterWalkAction, FilterWalkState } from "./types.js";

/** Where a walk stands after some moves. */
const walk = (...actions: readonly FilterWalkAction[]): FilterWalkState =>
  actions.reduce(
    reduceFilterWalk,
    reduceFilterWalk(undefined, { type: "open" }),
  );

const FIELD = { type: "chooseField", field: "status" } as const;
const OPERATOR = { type: "chooseOperator", operator: "isAny" } as const;
const TICK = { type: "toggleValue", operand: "failed" } as const;
const BACK = { type: "back" } as const;

describe("reduceFilterWalk", () => {
  it("walks field, operator and value", () => {
    expect(walk().step).toBe("field");
    expect(walk(FIELD)).toMatchObject({ step: "operator", field: "status" });
    expect(walk(FIELD, OPERATOR)).toMatchObject({
      step: "value",
      field: "status",
      operator: "isAny",
    });
  });

  it("toggles values, and types one", () => {
    const other = { type: "toggleValue", operand: "new" } as const;
    expect(walk(FIELD, OPERATOR, TICK, other, TICK).operands).toEqual(["new"]);
    expect(walk(FIELD, OPERATOR, { type: "type", text: "4" }).typed).toBe("4");
  });

  it("holds why a value cannot apply until it changes", () => {
    const invalid = { type: "invalid", reason: "not a number" } as const;
    expect(walk(FIELD, OPERATOR, invalid).invalid).toBe("not a number");
    for (const change of [TICK, BACK, { type: "type", text: "4" }] as const) {
      expect(walk(FIELD, OPERATOR, invalid, change).invalid).toBeNull();
    }
  });

  it("goes back a step at a time, and out of the first", () => {
    expect(walk(FIELD, OPERATOR, BACK).step).toBe("operator");
    expect(walk(FIELD, OPERATOR, BACK, BACK).step).toBe("field");
    expect(walk(BACK)).toEqual(walk({ type: "leave" }));
    expect(walk(FIELD, { type: "leave" })).toMatchObject({
      step: "closed",
      field: null,
    });
  });

  it("keeps what follows a choice made again, and drops it for another", () => {
    const back = walk(FIELD, OPERATOR, TICK, BACK, BACK);
    const again = [FIELD, OPERATOR].reduce(reduceFilterWalk, back);
    expect(again.operands).toEqual(["failed"]);
    const none = { type: "chooseOperator", operator: "isNone" } as const;
    expect(walk(FIELD, OPERATOR, TICK, BACK, none)).toMatchObject({
      field: "status",
      operands: [],
    });
    const pool = { type: "chooseField", field: "pool" } as const;
    expect(reduceFilterWalk(back, pool)).toMatchObject({
      operator: null,
      operands: [],
    });
  });
});
