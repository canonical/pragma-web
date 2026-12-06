import { describe, expect, it } from "vitest";
import readGlobals from "./readGlobals.js";

describe("readGlobals", () => {
  it("forces what the toolbar sets", () => {
    expect(readGlobals({ reducedMotion: "always", lazy: "near" })).toEqual({
      reducedMotion: true,
      lazy: true,
    });
    expect(readGlobals({ reducedMotion: "never", lazy: "everywhere" })).toEqual(
      { reducedMotion: false, lazy: false },
    );
  });
  it("forces nothing at the defaults, or before the global is set", () => {
    expect(readGlobals({ reducedMotion: "user", lazy: "scene" })).toEqual({});
    expect(readGlobals(undefined)).toEqual({});
  });
});
