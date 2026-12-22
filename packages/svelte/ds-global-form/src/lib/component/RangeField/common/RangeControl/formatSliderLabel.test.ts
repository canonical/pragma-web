import { describe, expect, it } from "vitest";
import formatSliderLabel from "./formatSliderLabel.js";

describe("formatSliderLabel", () => {
  it("appends (slider) to plain names", () => {
    expect(formatSliderLabel("volume")).toBe("volume (slider)");
  });

  it("strips wire-encoding prefixes, array brackets and suffixes", () => {
    expect(formatSliderLabel("n:budget.riskTolerance/abc123")).toBe(
      "budget.riskTolerance (slider)",
    );
    expect(formatSliderLabel("b:flags[]/xyz")).toBe("flags (slider)");
    expect(formatSliderLabel("i:items[].count/1")).toBe("items.count (slider)");
  });

  it("falls back to Slider when empty after stripping", () => {
    expect(formatSliderLabel(undefined)).toBe("Slider");
    expect(formatSliderLabel(null)).toBe("Slider");
    expect(formatSliderLabel("")).toBe("Slider");
    expect(formatSliderLabel("n:/abc")).toBe("Slider");
  });
});
