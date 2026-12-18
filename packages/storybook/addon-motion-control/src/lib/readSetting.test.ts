import { describe, expect, it } from "vitest";
import readSetting from "./readSetting.js";

describe("readSetting", () => {
  it("reads the setting the addon's global holds", () => {
    expect(readSetting({ motionControl: { reducedMotion: "always" } })).toEqual(
      { reducedMotion: "always" },
    );
  });
  it("reads nothing set before the global is, or when it is left out", () => {
    expect(readSetting()).toEqual({});
    expect(readSetting({ backgrounds: { value: "dark" } })).toEqual({});
  });
  it("reads nothing set from a reduced motion the addon does not have", () => {
    expect(
      readSetting({ motionControl: { reducedMotion: "bogus" as never } }),
    ).toEqual({});
    expect(readSetting({ motionControl: {} })).toEqual({});
  });
  it("reads the pose the global holds, beside the reduced motion or alone", () => {
    expect(readSetting({ motionControl: { pose: "reply" } })).toEqual({
      pose: "reply",
    });
    expect(
      readSetting({ motionControl: { reducedMotion: "never", pose: "end" } }),
    ).toEqual({ reducedMotion: "never", pose: "end" });
  });
  it("leaves out a pose that is not a word, as a link written by hand may hold", () => {
    for (const pose of ["", 2, true, null, { at: "end" }]) {
      expect(
        readSetting({
          motionControl: { reducedMotion: "always", pose: pose as never },
        }),
      ).toEqual({ reducedMotion: "always" });
    }
  });
  it("reads nothing set from a global that does not hold a setting's fields: a word, a list, nothing", () => {
    for (const held of ["always", ["always"], null, 1]) {
      expect(readSetting({ motionControl: held as never })).toEqual({});
    }
  });
});
