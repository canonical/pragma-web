import { describe, expect, it } from "vitest";
import toAnchorPlacement from "./toAnchorPlacement.js";

describe("toAnchorPlacement", () => {
  it("takes the default placements when none are given", () => {
    expect(toAnchorPlacement()).toEqual({
      side: "block-start",
      fallbacks:
        "--tooltip-placement-block-end, --tooltip-placement-inline-start, --tooltip-placement-inline-end",
      centred: true,
    });
  });

  it("lists each other side once, in order", () => {
    expect(
      toAnchorPlacement([
        "inline-end",
        { side: "inline-end", align: "center" },
        "block-end",
      ]),
    ).toEqual({
      side: "inline-end",
      fallbacks: "--tooltip-placement-block-end",
      centred: true,
    });
  });

  it("has no fallback for a single side", () => {
    expect(toAnchorPlacement(["block-end"]).fallbacks).toBe("none");
  });

  it("reports an aligned placement as not centred", () => {
    expect(
      toAnchorPlacement(["block-start", { side: "block-end", align: "end" }])
        .centred,
    ).toBe(false);
  });

  it("falls back to the block-start side for an empty list", () => {
    expect(toAnchorPlacement([])).toEqual({
      side: "block-start",
      fallbacks: "none",
      centred: true,
    });
  });
});
