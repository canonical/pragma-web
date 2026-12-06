import { describe, expect, it } from "vitest";
import checkStep from "./checkStep.js";

const frame = { frame: "b" };
const at = "scene add, step 2";
const errorsOf = (step: unknown, next: unknown = frame, names?: string[]) =>
  checkStep(step, next, at, names && new Set(names)).errors;
const warningsOf = (step: unknown, next: unknown = frame) =>
  checkStep(step, next, at).warnings;

describe("checkStep", () => {
  it("lets a tap, a click or a hold wait for the reader, and no other interaction", () => {
    for (const kind of ["tap", "click", "hold"]) {
      expect(
        checkStep({ do: kind, on: ".row", practice: true }, undefined, "s")
          .errors,
      ).toEqual([]);
    }
    expect(
      checkStep({ do: "slide", on: ".row", practice: true }, undefined, "s")
        .errors,
    ).toEqual([
      "s: only a tap, a click or a hold can wait for the reader to practise it.",
    ]);
  });
  it("passes a frame and a aimed interaction followed by a frame", () => {
    expect(
      checkStep(
        { frame: "a", hold: 0, say: "At rest." },
        frame,
        at,
        new Set(["a"]),
      ),
    ).toEqual({ errors: [], warnings: [] });
    expect(
      checkStep({ do: "tap", on: ".line", at: [0.5, 1] }, frame, at),
    ).toEqual({ errors: [], warnings: [] });
  });
  it("refuses what is neither a frame nor an interaction, or both", () => {
    expect(errorsOf(null)).toEqual([
      `${at}: a step shows a frame or does one interaction, not both and not neither.`,
    ]);
    expect(errorsOf({})).toHaveLength(1);
    expect(errorsOf({ frame: "a", do: "tap" })).toHaveLength(1);
  });
  it("refuses a frame that does not exist, and leaves names alone when none are given", () => {
    expect(errorsOf({ frame: "c" }, frame, ["a"])).toEqual([
      `${at}: no frame is named c.`,
    ]);
    expect(errorsOf({ frame: "c" })).toEqual([]);
  });
  it("refuses a hold that is not a duration", () => {
    expect(errorsOf({ frame: "a", hold: -1 })).toEqual([
      `${at}: hold must be a number of milliseconds.`,
    ]);
    expect(errorsOf({ frame: "a", hold: "long" })).toHaveLength(1);
  });
  it("lets a frame come in without the cut, and refuses any other kind of cut", () => {
    expect(errorsOf({ frame: "a", cut: "none" })).toEqual([]);
    expect(errorsOf({ frame: "a", cut: "fade" })).toEqual([
      `${at}: a frame's cut is none, or left out.`,
    ]);
  });
  it("refuses an unknown interaction and names the ones that exist", () => {
    expect(errorsOf({ do: "swipe" }).at(0)).toMatch(
      /swipe is not an interaction\. Use one of: tap, hold/,
    );
  });
  it("refuses a key without a name", () => {
    expect(errorsOf({ do: "key" })).toEqual([
      `${at}: a key step needs k, the name on the keycap.`,
    ]);
    expect(errorsOf({ do: "key", k: "Enter" })).toEqual([]);
  });
  it("refuses a slide that goes nowhere known", () => {
    expect(errorsOf({ do: "slide", on: ".row", to: "left" })).toEqual([
      `${at}: a slide goes to start or to end.`,
    ]);
    expect(errorsOf({ do: "slide", on: ".row", depth: "far" })).toEqual([
      `${at}: a slide's depth is short or deep.`,
    ]);
    expect(
      errorsOf({ do: "slide", on: ".row", to: "end", depth: "deep" }),
    ).toEqual([]);
    expect(
      errorsOf({ do: "slide", on: ".row", to: "start", depth: "short" }),
    ).toEqual([]);
  });
  it("refuses a target that is not a selector", () => {
    expect(errorsOf({ do: "move", on: " " })).toEqual([
      `${at}: on must be a CSS selector.`,
    ]);
    expect(errorsOf({ do: "move", on: 3 })).toHaveLength(1);
  });
  it("refuses a place that is not two fractions", () => {
    expect(errorsOf({ do: "move", on: ".x", at: [0.5, 2] })).toEqual([
      `${at}: at is two fractions between 0 and 1.`,
    ]);
    expect(errorsOf({ do: "move", on: ".x", at: [0.5] })).toHaveLength(1);
    expect(errorsOf({ do: "move", on: ".x", at: "middle" })).toHaveLength(1);
    expect(errorsOf({ do: "move", on: ".x", at: ["a", 0] })).toHaveLength(1);
  });
  it("questions an interaction with no target", () => {
    expect(warningsOf({ do: "tap" })).toEqual([
      `${at}: tap has no target (on), so it lands in the middle of the screen.`,
    ]);
    expect(warningsOf({ do: "drag" })).toEqual([]);
  });
  it("questions an interaction whose effect is never shown", () => {
    expect(warningsOf({ do: "tap", on: ".x" }, null)).toEqual([
      `${at}: nothing shows what this tap did. Follow it with a frame.`,
    ]);
    expect(warningsOf({ do: "tap", on: ".x" }, { do: "wait" })).toHaveLength(1);
    expect(
      warningsOf({ do: "tap", on: ".x" }, { do: "key", k: "Enter" }),
    ).toEqual([]);
    expect(warningsOf({ do: "wait" }, null)).toEqual([]);
  });
  it("questions a caption too long to read at a glance", () => {
    expect(warningsOf({ frame: "a", say: "x".repeat(91) })).toEqual([
      `${at}: the caption is 91 characters; keep it under 90.`,
    ]);
  });
});
