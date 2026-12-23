import { describe, expect, it } from "vitest";
import { CLOSED_WALK, SEARCH_PAST } from "./constants.js";

describe("the quick filters' constants", () => {
  it("searches past ten options, and starts the walk closed", () => {
    expect(SEARCH_PAST).toBe(10);
    expect(CLOSED_WALK).toMatchObject({ step: "closed", operands: [] });
    expect(Object.isFrozen(CLOSED_WALK)).toBe(true);
  });
});
