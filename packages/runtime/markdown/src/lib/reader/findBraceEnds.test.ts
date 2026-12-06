import { describe, expect, it } from "vitest";
import findBraceEnds from "./findBraceEnds.js";

describe("findBraceEnds", () => {
  it("finds where each brace-balanced value ends", () => {
    expect([...findBraceEnds("{a{b}}{")]).toEqual([6, -1, 5, -1, -1, -1, -1]);
    expect([...findBraceEnds("}{")]).toEqual([-1, -1]);
  });
});
