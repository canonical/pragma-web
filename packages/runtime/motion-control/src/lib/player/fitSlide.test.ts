import { describe, expect, it } from "vitest";
import fitSlide from "./fitSlide.js";

describe("fitSlide", () => {
  it("measures the slide in hundredths of its height", () => {
    expect(
      fitSlide({ width: 3840, height: 2400 }, { width: 100, height: 100 }).unit,
    ).toBe(24);
  });
  it("scales the scene to fill what the padding leaves, whole, by its tighter side", () => {
    // 2400 high, 6% padding top and bottom: 2112 of height, 3552 of width.
    expect(
      fitSlide({ width: 3840, height: 2400 }, { width: 342, height: 528 })
        .scale,
    ).toBe(4);
    expect(
      fitSlide({ width: 3840, height: 2400 }, { width: 1184, height: 300 })
        .scale,
    ).toBe(3);
  });
  it("leaves room for a title and a caption", () => {
    // A title takes 6 + 3 hundredths, a caption 4.5 + 3: 2112 less 216 less 180 is 1716.
    const fit = fitSlide(
      {
        width: 3840,
        height: 2400,
        title: "Adding a task",
        caption: "A tap, then words.",
      },
      { width: 100, height: 429 },
    );
    expect(fit.scale).toBe(4);
  });
  it("leaves a scene that has no size yet as it is", () => {
    expect(
      fitSlide({ width: 1920, height: 1080 }, { width: 0, height: 0 }).scale,
    ).toBe(1);
  });
});
