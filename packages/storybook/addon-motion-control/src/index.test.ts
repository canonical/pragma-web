import { describe, expect, it } from "vitest";
import * as surface from "./index.js";

describe("the package's surface", () => {
  it("offers the decorator and the keys of what a story may set, and nothing else", () => {
    expect(Object.keys(surface).sort()).toEqual([
      "KEY_FRAME_PLAYER",
      "KEY_LAZY",
      "KEY_REDUCED_MOTION",
      "PARAM_KEY",
      "withMotionControl",
    ]);
  });
});
