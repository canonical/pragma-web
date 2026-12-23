import { describe, expect, it } from "vitest";
import { DEFAULT_SIZING, RESIZE_STEP, WIDTH_TOLERANCE } from "./constants.js";

describe("DEFAULT_SIZING", () => {
  it("shares the space evenly, over a least width, and is frozen", () => {
    expect(DEFAULT_SIZING).toEqual({ kind: "flex", weight: 1, minPx: 96 });
    expect(Object.isFrozen(DEFAULT_SIZING)).toBe(true);
  });
});

describe("WIDTH_TOLERANCE", () => {
  it("never swallows a step of the arrow keys", () => {
    expect(WIDTH_TOLERANCE).toBeLessThan(RESIZE_STEP);
  });
});
