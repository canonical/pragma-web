import { describe, expect, it } from "vitest";
import * as surface from "./index.js";

describe("the package's surface", () => {
  it("offers the scene, the hint, the slide, the provider and the hook, and nothing else", () => {
    expect(Object.keys(surface).sort()).toEqual([
      "MotionHint",
      "MotionProvider",
      "MotionScene",
      "MotionSlide",
      "useMotion",
    ]);
  });
  it("offers the frame of a scene as a part of the scene and of the hint", () => {
    expect(surface.MotionScene.Frame).toBe(surface.MotionHint.Frame);
  });
});
