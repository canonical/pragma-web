import { describe, expect, it } from "vitest";
import computeRangeDefault from "./computeRangeDefault.js";

describe("computeRangeDefault", () => {
  it("returns a numeric default value", () => {
    expect(computeRangeDefault(0, 10, 1, 7)).toBe(7);
    expect(computeRangeDefault(0, 10, 1, "3")).toBe(3);
  });

  it("ignores a default value that is not a number", () => {
    expect(computeRangeDefault(0, 10, 1, "")).toBe(5);
    expect(computeRangeDefault(0, 10, 1, "loud")).toBe(5);
    expect(computeRangeDefault(0, 10, 1, ["3"])).toBe(5);
  });

  it("falls back to the midpoint, as the native range input does", () => {
    expect(computeRangeDefault(0, 100)).toBe(50);
    expect(computeRangeDefault(-10, 10)).toBe(0);
  });

  it("falls back to the minimum when the maximum is below it", () => {
    expect(computeRangeDefault(8, 2)).toBe(8);
  });

  it("moves the midpoint to the nearest step from the minimum, up on a tie", () => {
    expect(computeRangeDefault(0, 10, 3)).toBe(6);
    expect(computeRangeDefault(0, 5, 1)).toBe(3);
    expect(computeRangeDefault(1, 10, 4)).toBe(5);
    expect(computeRangeDefault(0, 1, 0.1)).toBe(0.5);
    expect(computeRangeDefault(0, 0.7, 0.1)).toBe(0.4);
  });

  it("keeps the minimum when the step is wider than the range", () => {
    expect(computeRangeDefault(0, 2, 3)).toBe(0);
  });

  it("keeps the midpoint for any step, and counts an invalid step as 1", () => {
    expect(computeRangeDefault(0, 5, "any")).toBe(2.5);
    expect(computeRangeDefault(0, 5, 0)).toBe(3);
    expect(computeRangeDefault(0, 5, "wide")).toBe(3);
  });
});
