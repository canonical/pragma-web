import { describe, expect, it } from "vitest";
import findLanding from "./findLanding.js";

const isEven = (value: number): boolean => value % 2 === 0;

describe("findLanding", () => {
  it("lands on the item it reaches when that one accepts it", () => {
    expect(findLanding([2, 4, 6, 8], isEven, 0, 2, false)).toBe(6);
    expect(findLanding([2, 4, 6, 8], isEven, 3, -2, false)).toBe(4);
  });

  it("passes over the items that do not accept it, either way", () => {
    expect(findLanding([2, 1, 3, 4], isEven, 0, 1, false)).toBe(4);
    expect(findLanding([2, 1, 3, 4], isEven, 3, -1, false)).toBe(2);
  });

  it("enters the items from outside", () => {
    expect(findLanding([2, 4], isEven, -1, 1, true)).toBe(2);
    expect(findLanding([2, 4], isEven, 2, -1, true)).toBe(4);
  });

  describe("at an end", () => {
    it("stops there, and turns back where nothing ahead accepts it", () => {
      expect(findLanding([2, 4, 6], isEven, 1, 10, false)).toBe(6);
      expect(findLanding([2, 4, 1], isEven, 0, 10, false)).toBe(4);
      expect(findLanding([1, 4, 6], isEven, 2, -10, false)).toBe(4);
    });

    it("goes round, however far the move", () => {
      expect(findLanding([2, 4, 1], isEven, 1, 1, true)).toBe(2);
      expect(findLanding([1, 4, 6], isEven, 1, -1, true)).toBe(6);
      expect(findLanding([2, 4, 6], isEven, 0, 10, true)).toBe(4);
      expect(findLanding([2, 4, 6], isEven, 0, -10, true)).toBe(6);
    });
  });

  it("lands nowhere where nothing accepts it, or nothing is there", () => {
    expect(findLanding([1, 3], isEven, 0, 1, true)).toBeUndefined();
    expect(findLanding([1, 3], isEven, 0, 1, false)).toBeUndefined();
    expect(findLanding([], isEven, -1, 1, true)).toBeUndefined();
    expect(findLanding([], isEven, 0, -10, false)).toBeUndefined();
  });
});
