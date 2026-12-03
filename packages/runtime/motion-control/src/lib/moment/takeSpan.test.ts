import { describe, expect, it } from "vitest";
import takeSpan from "./takeSpan.js";

describe("takeSpan", () => {
  it("is 0 before the part and 1 after it", () => {
    expect(takeSpan(0.1, 0.2, 0.6)).toBe(0);
    expect(takeSpan(0.9, 0.2, 0.6)).toBe(1);
  });
  it("is the part's own progress in between", () => {
    expect(takeSpan(0.4, 0.2, 0.6)).toBeCloseTo(0.5);
  });
});
