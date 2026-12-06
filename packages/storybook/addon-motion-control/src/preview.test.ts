import { describe, expect, it } from "vitest";
import { GLOBAL_KEY } from "./constants.js";
import { withMotionControl } from "./lib/index.js";
import preview from "./preview.js";

describe("preview", () => {
  it("wraps every story in the decorator, with the toolbar's settings at their defaults", () => {
    expect(preview.decorators).toEqual([withMotionControl]);
    expect(preview.initialGlobals).toEqual({
      [GLOBAL_KEY]: { reducedMotion: "user", lazy: "scene" },
    });
  });
});
