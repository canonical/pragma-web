import { describe, expect, it } from "vitest";
import {
  CLOSED_WALK,
  FILTERS_ID,
  INPUT_ID,
  LIST_ID,
  WALK_ID,
} from "./constants.js";

describe("CLOSED_WALK", () => {
  it("holds nothing, and cannot change", () => {
    expect(CLOSED_WALK).toEqual({
      step: "closed",
      field: null,
      operator: null,
      operands: [],
      typed: "",
      invalid: null,
    });
    expect(Object.isFrozen(CLOSED_WALK)).toBe(true);
  });
});

describe("the ids of the sheet's controls", () => {
  it("are apart from each other", () => {
    expect(new Set([WALK_ID, LIST_ID, INPUT_ID, FILTERS_ID]).size).toBe(4);
  });
});
