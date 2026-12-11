import { describe, expect, it } from "vitest";
import readReducedMotion from "./readReducedMotion.js";

describe("readReducedMotion", () => {
  it("forces what the toolbar sets", () => {
    expect(
      readReducedMotion({ motionControl: { reducedMotion: "always" } }),
    ).toBe(true);
    expect(
      readReducedMotion({ motionControl: { reducedMotion: "never" } }),
    ).toBe(false);
  });
  it("forces nothing at the default, or before the global is set", () => {
    expect(
      readReducedMotion({ motionControl: { reducedMotion: "user" } }),
    ).toBeUndefined();
    expect(readReducedMotion({ motionControl: {} })).toBeUndefined();
    expect(readReducedMotion()).toBeUndefined();
    expect(
      readReducedMotion({ motionControl: "always" as never }),
    ).toBeUndefined();
  });
});
