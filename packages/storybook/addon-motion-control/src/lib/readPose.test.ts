import { afterEach, describe, expect, it, vi } from "vitest";
import readPose from "./readPose.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readPose", () => {
  it("reads the pose the addon's global sets, wherever the story is shown", () => {
    const globals = { motionControl: { pose: "reply" } };
    expect(readPose(globals, false)).toBe("reply");
    expect(readPose(globals, true)).toBe("reply");
  });
  it("holds a story that sets none at its end while Chromatic takes its snapshot", () => {
    expect(readPose({}, true)).toBe("end");
    expect(readPose({ motionControl: { reducedMotion: "always" } }, true)).toBe(
      "end",
    );
  });
  it("reads none for a story that sets none, anywhere else", () => {
    expect(readPose({}, false)).toBeUndefined();
    expect(readPose(undefined, false)).toBeUndefined();
  });
  it("asks the page whether Chromatic looks at it when it is not told", () => {
    expect(readPose()).toBeUndefined();
    vi.stubGlobal("window", {
      navigator: { userAgent: "Chromatic" },
      location: { href: "http://localhost/" },
    });
    expect(readPose()).toBe("end");
  });
});
