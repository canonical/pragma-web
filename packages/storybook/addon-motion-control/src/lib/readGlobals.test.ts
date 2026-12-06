import { describe, expect, it } from "vitest";
import readGlobals from "./readGlobals.js";

describe("readGlobals", () => {
  it("forces what the toolbar sets", () => {
    expect(
      readGlobals({ motionReducedMotion: "always", motionLazy: "near" }),
    ).toEqual({ reducedMotion: true, lazy: true });
    expect(
      readGlobals({ motionReducedMotion: "never", motionLazy: "everywhere" }),
    ).toEqual({ reducedMotion: false, lazy: false });
  });
  it("forces nothing at the defaults, or before the globals are set", () => {
    expect(
      readGlobals({ motionReducedMotion: "user", motionLazy: "scene" }),
    ).toEqual({});
    expect(readGlobals()).toEqual({});
  });
});
