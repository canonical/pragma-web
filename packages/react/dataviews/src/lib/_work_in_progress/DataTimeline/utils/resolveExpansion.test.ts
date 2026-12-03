import { describe, expect, it } from "vitest";
import resolveExpansion from "./resolveExpansion.js";

describe("resolveExpansion", () => {
  it("hides nothing on a page shorter than the events shown at first", () => {
    expect(resolveExpansion(10, 0, { initialVisible: 60 }, false)).toEqual({
      topCount: 0,
      bottomCount: 10,
      hiddenCount: 0,
      indicatorPosition: null,
      step: 4,
      fetchesMore: false,
    });
  });

  it("shows the first 8 events and reveals 4 at a time by default", () => {
    expect(resolveExpansion(20, 0, {}, false)).toMatchObject({
      bottomCount: 8,
      hiddenCount: 12,
      indicatorPosition: "bottom",
      step: 4,
    });
  });

  it("shows what was revealed past the first events, up to the whole page", () => {
    const expansion = { initialVisible: 60, step: 20 };
    expect(resolveExpansion(100, 20, expansion, false)).toMatchObject({
      bottomCount: 80,
      hiddenCount: 20,
    });
    expect(
      resolveExpansion(100, Number.POSITIVE_INFINITY, expansion, false),
    ).toMatchObject({
      bottomCount: 100,
      hiddenCount: 0,
      indicatorPosition: null,
    });
  });

  it("shows the first and last halves of the events under the middle method", () => {
    const expansion = { method: "middle", initialVisible: 60 } as const;
    expect(resolveExpansion(100, 0, expansion, false)).toMatchObject({
      topCount: 30,
      bottomCount: 30,
      hiddenCount: 40,
      indicatorPosition: "middle",
    });
    expect(resolveExpansion(100, 20, expansion, false)).toMatchObject({
      topCount: 30,
      bottomCount: 50,
      hiddenCount: 20,
    });
  });

  it("shows every event under the none method, or with no expansion", () => {
    for (const expansion of [{ method: "none" } as const, false as const]) {
      expect(resolveExpansion(100, 0, expansion, false)).toMatchObject({
        topCount: 0,
        bottomCount: 100,
        hiddenCount: 0,
        indicatorPosition: null,
      });
    }
  });

  it("shows nothing at first for a negative count of events to show", () => {
    expect(resolveExpansion(3, 0, { initialVisible: -2 }, false)).toMatchObject(
      { bottomCount: 0, hiddenCount: 3, indicatorPosition: "bottom" },
    );
  });

  it("reaches past the page only once every event on it shows", () => {
    const expansion = { initialVisible: 6, step: 4 };
    expect(resolveExpansion(10, 0, expansion, true)).toMatchObject({
      hiddenCount: 4,
      fetchesMore: false,
      indicatorPosition: "bottom",
    });
    expect(resolveExpansion(10, 4, expansion, true)).toMatchObject({
      hiddenCount: 0,
      fetchesMore: true,
      indicatorPosition: "bottom",
    });
  });

  it("reaches past the page from the bottom under the middle method", () => {
    expect(
      resolveExpansion(4, 0, { method: "middle", initialVisible: 4 }, true),
    ).toMatchObject({
      topCount: 2,
      bottomCount: 2,
      indicatorPosition: "bottom",
      fetchesMore: true,
    });
  });
});
