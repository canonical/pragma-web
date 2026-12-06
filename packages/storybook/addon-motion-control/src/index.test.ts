import { describe, expect, it } from "vitest";
import type { MotionControlGlobals, MotionControlParameters } from "./index.js";
import * as surface from "./index.js";

describe("the package's surface", () => {
  it("offers types only: registering the addon is its setup", () => {
    expect(Object.keys(surface)).toEqual([]);
  });
  it("types what a story sets: the global and the parameter, both under `motionControl`", () => {
    const story = {
      globals: {
        motionControl: { reducedMotion: "always" },
      } satisfies MotionControlGlobals,
      parameters: {
        motionControl: { disable: true },
      } satisfies MotionControlParameters,
    };
    expect(Object.keys(story.globals)).toEqual(Object.keys(story.parameters));
  });
});
