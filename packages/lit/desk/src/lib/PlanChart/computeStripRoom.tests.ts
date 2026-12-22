import { describe, expect, it } from "vitest";
import computeStripRoom from "./computeStripRoom.js";
import { HEADING_HEIGHT } from "./constants.js";

describe("computeStripRoom", () => {
  it("adds no room at 100% and above", () => {
    for (const zoom of [1, 1.25, 1.75]) expect(computeStripRoom(zoom)).toBe(0);
  });
  it("adds the room a heading loses to the zoom below 100%", () => {
    expect(computeStripRoom(0.5)).toBe(HEADING_HEIGHT);
    expect(computeStripRoom(0.25)).toBe(3 * HEADING_HEIGHT);
  });
  it("leaves each strip the height of its heading on screen", () => {
    for (const zoom of [0.25, 0.4, 0.5, 0.9])
      expect((HEADING_HEIGHT + computeStripRoom(zoom)) * zoom).toBeCloseTo(
        HEADING_HEIGHT,
      );
  });
});
