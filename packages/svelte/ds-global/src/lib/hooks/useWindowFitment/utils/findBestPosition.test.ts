import { describe, expect, it } from "vitest";
import createRect from "../../../../testing/createRect.js";
import findBestPosition from "./findBestPosition.js";

describe("findBestPosition", () => {
  const bounds = { top: 0, left: 0, right: 400, bottom: 400 };
  const popup = createRect(0, 0, 100, 50);

  it("takes the first placement that fits", () => {
    const target = createRect(150, 10, 40, 20);
    const best = findBestPosition(
      target,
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

  it("keeps the first placement when it fits", () => {
    const target = createRect(150, 200, 40, 20);
    const best = findBestPosition(
      target,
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

  it("falls back to the first placement when none fits and auto-fit is off", () => {
    const target = createRect(0, 0, 400, 400);
    const best = findBestPosition(
      target,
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
    const target = createRect(370, 10, 20, 20);
    const best = findBestPosition(
      target,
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
    const tall = createRect(0, 0, 100, 380);
    const best = findBestPosition(
      createRect(10, 100, 20, 20),
      tall,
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
      createRect(370, 100, 20, 20),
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
      findBestPosition(createRect(0, 0, 1, 1), popup, [], {
        distance: 0,
        bounds,
        autoFit: false,
      }),
    ).toThrow("Preferred directions must not be empty.");
  });
});
