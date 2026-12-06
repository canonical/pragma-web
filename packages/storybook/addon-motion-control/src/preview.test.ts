import { describe, expect, it } from "vitest";
import { KEY_FRAME_PLAYER, KEY_LAZY, KEY_REDUCED_MOTION } from "./constants.js";
import { withMotionControl } from "./lib/index.js";
import preview from "./preview.js";

describe("preview", () => {
  it("wraps every story in the decorator, with the toolbar's settings at their defaults", () => {
    expect(preview.decorators).toEqual([withMotionControl]);
    expect(preview.initialGlobals).toEqual({
      [KEY_REDUCED_MOTION]: "user",
      [KEY_LAZY]: "scene",
      [KEY_FRAME_PLAYER]: "hidden",
    });
  });
});
