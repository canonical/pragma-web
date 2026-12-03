import { describe, expect, it } from "vitest";
import formatSpeed from "./formatSpeed.js";

describe("formatSpeed", () => {
  it("writes a speed as a number of times", () => {
    expect(formatSpeed(1)).toBe("1×");
    expect(formatSpeed(2)).toBe("2×");
  });
  it("writes half speed as a fraction", () => {
    expect(formatSpeed(0.5)).toBe("½×");
  });
});
