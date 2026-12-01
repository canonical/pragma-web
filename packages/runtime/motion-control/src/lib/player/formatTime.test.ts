import { describe, expect, it } from "vitest";
import formatTime from "./formatTime.js";

describe("formatTime", () => {
  it("says how far in", () => {
    expect(formatTime("elapsed", 2400, 4200)).toBe("2.4 s");
    expect(formatTime("elapsed", 0, 4200)).toBe("0.0 s");
  });
  it("never says more than the whole", () => {
    expect(formatTime("elapsed", 9000, 4200)).toBe("4.2 s");
  });
  it("says how long the scene is", () => {
    expect(formatTime("total", 2400, 4200)).toBe("4.2 s");
  });
  it("says how much is left, with a minus sign, and never less than nothing", () => {
    expect(formatTime("remaining", 2400, 4200)).toBe("−1.8 s");
    expect(formatTime("remaining", 9000, 4200)).toBe("−0.0 s");
  });
});
