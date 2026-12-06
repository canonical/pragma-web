import { describe, expect, it } from "vitest";
import stripUrlWhitespace from "./stripUrlWhitespace.js";

describe("stripUrlWhitespace", () => {
  it("strips controls and spaces from the ends, and tabs and newlines from anywhere", () => {
    expect(stripUrlWhitespace(" \u0001\tjava\nscr\ript:x y \u0000")).toBe(
      "javascript:x y",
    );
  });

  it("keeps other whitespace, which a browser keeps too", () => {
    expect(stripUrlWhitespace(" javascript:x")).toBe(" javascript:x");
  });
});
