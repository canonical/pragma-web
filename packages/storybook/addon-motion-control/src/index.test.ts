import type { Globals, Parameters } from "storybook/internal/types";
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
  it("types the pose a story holds its scenes at, beside the reduced motion or alone", () => {
    const story = {
      globals: {
        motionControl: { pose: "reply" },
      } satisfies MotionControlGlobals,
    };
    const both = {
      motionControl: { reducedMotion: "always", pose: "end" },
    } satisfies MotionControlGlobals;
    expect([story.globals.motionControl.pose, both.motionControl.pose]).toEqual(
      ["reply", "end"],
    );
  });
  it("types them beside what other addons take, as Storybook's own types do", () => {
    // What a story writes in one literal: the addon's key and any other addon's.
    const parameters = {
      motionControl: { disable: true },
      layout: "centered",
    } satisfies MotionControlParameters;
    const globals = {
      motionControl: { reducedMotion: "never" },
      backgrounds: { value: "dark" },
    } satisfies MotionControlGlobals;
    // And they are Storybook's own `Parameters` and `Globals`, wherever those are asked for.
    const taken: [Parameters, Globals] = [
      parameters satisfies Parameters,
      globals satisfies Globals,
    ];
    expect(taken).toEqual([parameters, globals]);
  });
  it("still refuses a setting the addon does not have", () => {
    const wrong = {
      parameters: {
        // @ts-expect-error -- `disable` is a boolean.
        motionControl: { disable: "yes" },
      } satisfies MotionControlParameters,
      globals: {
        // @ts-expect-error -- `reducedMotion` is one of "user", "always" and "never".
        motionControl: { reducedMotion: "sometimes" },
      } satisfies MotionControlGlobals,
      posed: {
        // @ts-expect-error -- `pose` is a word: `start`, `end` or a frame's name, never a time.
        motionControl: { pose: 1200 },
      } satisfies MotionControlGlobals,
    };
    expect(Object.keys(wrong)).toEqual(["parameters", "globals", "posed"]);
  });
});
