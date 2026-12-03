import { describe, expect, it } from "vitest";
import getFakeMarginProperty from "./getFakeMarginProperty.js";

describe("getFakeMarginProperty", () => {
  it.each([
    ["top", "margin-bottom"],
    ["bottom", "margin-top"],
    ["left", "margin-right"],
    ["right", "margin-left"],
    [undefined, "margin-top"],
  ] as const)("puts the margin of a %s popup on its %s", (side, expected) => {
    expect(getFakeMarginProperty(side)).toBe(expected);
  });
});
