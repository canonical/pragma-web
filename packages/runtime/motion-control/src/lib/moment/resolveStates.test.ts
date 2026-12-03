import { describe, expect, it } from "vitest";
import type { Step } from "../cast/index.js";
import resolveStates from "./resolveStates.js";

const MOUSE: Step[] = [
  { frame: "a", hold: 500 },
  { do: "move", on: ".one" },
  { do: "click", on: ".two" },
  { do: "wheel", dy: -100 },
  { frame: "b", hold: 500 },
  { do: "wheel", on: ".three" },
];
const TOUCH: Step[] = [
  { frame: "a", hold: 500 },
  { do: "tap", on: ".field" },
  { do: "type", text: "words" },
  { do: "hold", on: ".row" },
  { do: "slide", on: ".row" },
  { do: "drag", on: ".list" },
  { do: "tap" },
  { do: "key", k: "Enter" },
];

describe("resolveStates", () => {
  describe("hover", () => {
    it("has nothing hovered before the pointer has been anywhere", () => {
      expect(resolveStates(MOUSE, 0, 0.5).hover).toBeUndefined();
      expect(resolveStates(MOUSE, 1, 0.1).hover).toBeUndefined();
    });
    it("hovers what the pointer moves to once it is nearly there, and nothing on the way", () => {
      expect(resolveStates(MOUSE, 1, 0.5).hover).toBeUndefined();
      expect(resolveStates(MOUSE, 1, 0.8).hover).toBe(".one");
    });
    it("keeps hovering what the pointer is leaving for the start of the next move", () => {
      expect(resolveStates(MOUSE, 2, 0.1).hover).toBe(".one");
      expect(resolveStates(MOUSE, 2, 0.3).hover).toBeUndefined();
    });
    it("hovers what a click goes to before the click presses it", () => {
      expect(resolveStates(MOUSE, 2, 0.5).hover).toBe(".two");
    });
    it("keeps hovering where the pointer rests, through steps that do not move it and into the next frame", () => {
      expect(resolveStates(MOUSE, 3, 0.5).hover).toBe(".two");
      expect(resolveStates(MOUSE, 4, 0.5).hover).toBe(".two");
    });
    it("hovers what the wheel is turned over at once", () => {
      expect(resolveStates(MOUSE, 5, 0).hover).toBe(".three");
    });
    it("hovers nothing by touch", () => {
      expect(resolveStates(TOUCH, 3, 0.5).hover).toBeUndefined();
    });
  });

  describe("active", () => {
    it("presses what is clicked from the press to the release, and not before or after", () => {
      expect(resolveStates(MOUSE, 2, 0.5).active).toBeUndefined();
      expect(resolveStates(MOUSE, 2, 0.7).active).toBe(".two");
      expect(resolveStates(MOUSE, 2, 0.9).active).toBeUndefined();
    });
    it("presses what is tapped while the finger is down", () => {
      expect(resolveStates(TOUCH, 1, 0.2).active).toBeUndefined();
      expect(resolveStates(TOUCH, 1, 0.5).active).toBe(".field");
      expect(resolveStates(TOUCH, 1, 0.9).active).toBeUndefined();
    });
    it("presses what is held, slid or dragged for the whole of the step", () => {
      expect(resolveStates(TOUCH, 3, 0).active).toBe(".row");
      expect(resolveStates(TOUCH, 4, 0.5).active).toBe(".row");
      expect(resolveStates(TOUCH, 5, 1).active).toBe(".list");
    });
    it("presses nothing during a step that presses nothing, or one with no target", () => {
      expect(resolveStates(MOUSE, 1, 0.9).active).toBeUndefined();
      expect(resolveStates(TOUCH, 6, 0.5).active).toBeUndefined();
      expect(resolveStates(TOUCH, 0, 0.5).active).toBeUndefined();
    });
  });

  describe("focus", () => {
    it("has no focus before anything is pressed or typed", () => {
      expect(resolveStates(TOUCH, 0, 1).focus).toBeUndefined();
      expect(resolveStates(TOUCH, 1, 0.2).focus).toBeUndefined();
    });
    it("goes to what is tapped or clicked once it is pressed, and stays", () => {
      expect(resolveStates(TOUCH, 1, 0.5).focus).toEqual({ on: ".field" });
      expect(resolveStates(MOUSE, 2, 0.5).focus).toBeUndefined();
      expect(resolveStates(MOUSE, 2, 0.7).focus).toEqual({ on: ".two" });
      expect(resolveStates(MOUSE, 5, 0.5).focus).toEqual({ on: ".two" });
    });
    it("goes to the line when words are typed, by a step or by a frame", () => {
      expect(resolveStates(TOUCH, 2, 0).focus).toEqual({ line: true });
      const typedFrame: Step[] = [{ frame: "a", hold: 500, type: true }];
      expect(resolveStates(typedFrame, 0, 0).focus).toEqual({ line: true });
    });
    it("goes to what is held, and is left alone by a slide, a drag, a key or a press with no target", () => {
      expect(resolveStates(TOUCH, 3, 0.5).focus).toEqual({ on: ".row" });
      const afterType = TOUCH.filter(
        (step) => !("do" in step && step.do === "hold"),
      );
      expect(resolveStates(afterType, 6, 1).focus).toEqual({ line: true });
    });
  });

  describe("visited", () => {
    it("counts what is clicked or tapped as followed from the press on, and for the rest of the scene", () => {
      expect(resolveStates(MOUSE, 2, 0.5).visited).toEqual([]);
      expect(resolveStates(MOUSE, 2, 0.7).visited).toEqual([".two"]);
      expect(resolveStates(MOUSE, 5, 0).visited).toEqual([".two"]);
    });
    it("does not count what is only held, slid or dragged", () => {
      expect(resolveStates(TOUCH, 7, 1).visited).toEqual([".field"]);
    });
  });

  it("is empty for a step that is not there", () => {
    expect(resolveStates([], 3, 0.5)).toEqual({ visited: [] });
  });
});
