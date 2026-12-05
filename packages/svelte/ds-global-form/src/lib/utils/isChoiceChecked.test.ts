import { describe, expect, it } from "vitest";
import isChoiceChecked from "./isChoiceChecked.js";

describe("isChoiceChecked", () => {
  it("compares a radio value and searches a checkbox selection", () => {
    expect(isChoiceChecked("a", "a", false)).toBe(true);
    expect(isChoiceChecked(["a"], "a", true)).toBe(true);
    expect(isChoiceChecked("a", "a", true)).toBe(false);
    expect(isChoiceChecked(undefined, "a", false)).toBe(false);
  });
});
