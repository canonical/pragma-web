import { describe, expect, it } from "vitest";
import normalizePlacement from "./normalizePlacement.js";

describe("normalizePlacement", () => {
  it("coerces a bare logical side to a centred placement", () => {
    expect(normalizePlacement("inline-end")).toEqual({
      side: "inline-end",
      align: "center",
    });
    expect(normalizePlacement("block-start")).toEqual({
      side: "block-start",
      align: "center",
    });
  });

  it("passes a placement object through unchanged", () => {
    const placement = { side: "inline-end", align: "start" } as const;
    expect(normalizePlacement(placement)).toBe(placement);
  });
});
