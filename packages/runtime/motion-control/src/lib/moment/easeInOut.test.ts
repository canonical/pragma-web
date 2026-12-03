import { describe, expect, it } from "vitest";
import easeInOut from "./easeInOut.js";

describe("easeInOut", () => {
  it("keeps the ends and the middle", () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBe(0.5);
    expect(easeInOut(1)).toBe(1);
  });
  it("is slow at both ends", () => {
    expect(easeInOut(0.25)).toBe(0.125);
    expect(easeInOut(0.75)).toBe(0.875);
  });
});
