import { describe, expect, it } from "vitest";
import createRect from "../../../../testing/createRect.js";
import calculateRelativePosition from "./calculateRelativePosition.js";

describe("calculateRelativePosition", () => {
  const target = createRect(100, 100, 40, 20);
  const popup = createRect(0, 0, 100, 30);

  it("places the popup above, centred, past the distance", () => {
    expect(
      calculateRelativePosition("top", "center", target, popup, 8),
    ).toEqual({ left: -30, top: -38 });
  });

  it("places the popup below, aligned to the start or end", () => {
    expect(
      calculateRelativePosition("bottom", "start", target, popup, 8),
    ).toEqual({ left: 0, top: 20 });
    expect(
      calculateRelativePosition("bottom", "end", target, popup, 8),
    ).toEqual({ left: -60, top: 20 });
  });

  it("places the popup to either side, aligned on the vertical axis", () => {
    expect(
      calculateRelativePosition("right", "center", target, popup, 8),
    ).toEqual({ left: 40, top: -5 });
    expect(
      calculateRelativePosition("left", "start", target, popup, 8),
    ).toEqual({ left: -108, top: 0 });
  });
});
