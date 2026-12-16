import { describe, expect, it } from "vitest";
import findBestPosition from "./findBestPosition.js";

/** A DOMRect stand-in. */
const makeRect = (
  left: number,
  top: number,
  width: number,
  height: number,
): DOMRect =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

describe("findBestPosition", () => {
  const bounds = { top: 0, left: 0, right: 400, bottom: 400 };
  const popup = makeRect(0, 0, 100, 50);

  it("keeps the first placement when it fits", () => {
    const best = findBestPosition(
      makeRect(150, 200, 40, 20),
      popup,
      [
        { direction: "top", align: "center" },
        { direction: "bottom", align: "center" },
      ],
      { distance: 0, bounds, autoFit: false },
    );
    expect(best).toEqual({
      positionName: "top",
      align: "center",
      position: { top: 150, left: 120 },
      fits: true,
      autoFitOffset: { top: 0, left: 0 },
    });
  });

  it("takes the first placement that fits", () => {
    const best = findBestPosition(
      makeRect(150, 10, 40, 20),
      popup,
      [
        { direction: "top", align: "center" },
        { direction: "bottom", align: "center" },
      ],
      { distance: 0, bounds, autoFit: false },
    );
    expect(best).toEqual({
      positionName: "bottom",
      align: "center",
      position: { top: 30, left: 120 },
      fits: true,
      autoFitOffset: { top: 0, left: 0 },
    });
  });

  it("aligns along the cross axis and keeps the distance on the near sides", () => {
    const target = makeRect(150, 150, 40, 20);
    const place = (
      direction: "top" | "bottom" | "left" | "right",
      align: "start" | "center" | "end",
    ) =>
      findBestPosition(target, popup, [{ direction, align }], {
        distance: 8,
        bounds,
        autoFit: false,
      }).position;
    expect(place("top", "start")).toEqual({ top: 92, left: 150 });
    expect(place("bottom", "end")).toEqual({ top: 170, left: 90 });
    expect(place("left", "start")).toEqual({ top: 150, left: 42 });
    expect(place("right", "end")).toEqual({ top: 120, left: 190 });
    expect(place("right", "center")).toEqual({ top: 135, left: 190 });
  });

  it("falls back to the first placement when none fits and auto-fit is off", () => {
    const best = findBestPosition(
      makeRect(0, 0, 400, 400),
      popup,
      [
        { direction: "top", align: "center" },
        { direction: "bottom", align: "center" },
      ],
      { distance: 0, bounds, autoFit: false },
    );
    expect(best).toMatchObject({ positionName: "top", fits: false });
  });

  it("clamps into bounds and keeps the least-clamped fallback with auto-fit", () => {
    const best = findBestPosition(
      makeRect(370, 10, 20, 20),
      popup,
      [
        { direction: "top", align: "center" },
        { direction: "right", align: "center" },
        { direction: "left", align: "center" },
      ],
      { distance: 0, bounds: { ...bounds, right: 380 }, autoFit: true },
    );
    expect(best).toMatchObject({
      positionName: "left",
      fits: false,
      position: { top: 0, left: 270 },
      autoFitOffset: { top: 5, left: 0 },
    });
  });

  it("clamps a popup that overflows the bottom or the left edge", () => {
    const best = findBestPosition(
      makeRect(10, 100, 20, 20),
      makeRect(0, 0, 100, 380),
      [{ direction: "bottom", align: "center" }],
      { distance: 0, bounds, autoFit: true },
    );
    expect(best).toMatchObject({
      position: { top: 20, left: 0 },
      autoFitOffset: { top: -100, left: -30 },
    });
  });

  it("clamps only the overflowing axis", () => {
    const best = findBestPosition(
      makeRect(370, 100, 20, 20),
      popup,
      [{ direction: "bottom", align: "center" }],
      { distance: 0, bounds: { ...bounds, right: 380 }, autoFit: true },
    );
    expect(best).toMatchObject({
      fits: false,
      position: { top: 120, left: 280 },
      autoFitOffset: { top: 0, left: 50 },
    });
  });

  it("throws without placements", () => {
    expect(() =>
      findBestPosition(makeRect(0, 0, 1, 1), popup, [], {
        distance: 0,
        bounds,
        autoFit: false,
      }),
    ).toThrow("Preferred directions must not be empty.");
  });
});
