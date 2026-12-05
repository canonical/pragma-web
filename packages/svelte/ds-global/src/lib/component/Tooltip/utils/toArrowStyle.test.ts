import { describe, expect, it } from "vitest";
import toArrowStyle from "./toArrowStyle.js";

describe("toArrowStyle", () => {
  it("shifts the arrow along the inline axis", () => {
    expect(toArrowStyle({ axis: "x", offset: 4 })).toBe(
      "--tooltip-arrow-offset-left: 4px",
    );
  });

  it("shifts the arrow along the block axis", () => {
    expect(toArrowStyle({ axis: "y", offset: -2 })).toBe(
      "--tooltip-arrow-offset-top: -2px",
    );
  });

  it("writes nothing without an offset", () => {
    expect(toArrowStyle()).toBeUndefined();
  });
});
