import { describe, expect, it } from "vitest";
import { FRAME_PLAYER } from "../constants.js";
import readGlobals from "./readGlobals.js";

describe("readGlobals", () => {
  it("forces what the toolbar sets", () => {
    expect(
      readGlobals({ motionReducedMotion: "always", motionLazy: "near" }),
    ).toEqual({ reducedMotion: true, lazy: true, show: FRAME_PLAYER });
    expect(
      readGlobals({
        motionReducedMotion: "never",
        motionLazy: "everywhere",
        motionFramePlayer: "shown",
      }),
    ).toEqual({ reducedMotion: false, lazy: false });
  });
  it("forces only that each scene's own player is hidden at the defaults, or before the globals are set", () => {
    expect(
      readGlobals({
        motionReducedMotion: "user",
        motionLazy: "scene",
        motionFramePlayer: "hidden",
      }),
    ).toEqual({ show: FRAME_PLAYER });
    expect(readGlobals()).toEqual({ show: FRAME_PLAYER });
  });
});
