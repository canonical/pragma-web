import { describe, expect, it } from "vitest";
import computeBounds from "./computeBounds.js";

describe("computeBounds", () => {
  it("insets the window by a single gutter on every side", () => {
    expect(computeBounds("10px", 800, 600)).toEqual({
      top: 10,
      left: 10,
      right: 790,
      bottom: 590,
    });
  });

  it("reads the gutter like CSS padding shorthand", () => {
    expect(computeBounds("10px 20px", 800, 600)).toEqual({
      top: 10,
      left: 20,
      right: 780,
      bottom: 590,
    });
    expect(computeBounds("10px 20px 30px 40px", 800, 600)).toEqual({
      top: 10,
      left: 40,
      right: 780,
      bottom: 570,
    });
  });

  it("treats an unparsable gutter as none", () => {
    expect(computeBounds("auto", 800, 600)).toEqual({
      top: 0,
      left: 0,
      right: 800,
      bottom: 600,
    });
  });
});
