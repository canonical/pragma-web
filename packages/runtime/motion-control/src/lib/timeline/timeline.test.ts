import { describe, expect, it } from "vitest";
import type { Scene } from "../cast/index.js";
import advanceClock from "./advanceClock.js";
import buildTimeline from "./buildTimeline.js";
import findKeyframe from "./findKeyframe.js";
import locateTime from "./locateTime.js";
import stepKeyframe from "./stepKeyframe.js";

const SCENE: Scene = {
  id: "one",
  title: "One",
  steps: [
    { frame: "a", hold: 1000 },
    { do: "tap", on: ".row", ms: 400, chapter: "Touch" },
    { do: "type", text: "abcdefghijklmn" },
    { frame: "b", hold: 500, type: true, chapter: "Keys" },
    { do: "type" },
    { do: "wait", ms: 100 },
  ],
};
const lines: Record<string, string> = { a: "", b: "Hello you" };
const build = (scene = SCENE) =>
  buildTimeline(scene, (name) => lines[name] ?? "");

describe("buildTimeline", () => {
  it("gives each step its duration and its start, and the scene its length", () => {
    const timeline = build();
    expect(timeline.durations.slice(0, 2)).toEqual([1000, 400]);
    expect(timeline.starts.slice(0, 3)).toEqual([0, 1000, 1400]);
    expect(timeline.total).toBe(
      timeline.durations.reduce((sum, ms) => sum + ms, 0),
    );
  });
  it("counts the characters a step types: its own words, or the words of the frame it is on", () => {
    expect(build().chars).toEqual([0, 0, 14, 9, 9, 0]);
  });
  it("makes typing last as long as its words", () => {
    const timeline = build();
    expect(timeline.durations[2]).toBe(1000);
    expect(timeline.durations[3]).toBeGreaterThan(500);
  });
  it("names the keyframes and the chapters", () => {
    const timeline = build();
    expect(timeline.keyframes).toEqual([0, 3]);
    expect(timeline.chapters).toEqual([
      { name: "Touch", index: 1 },
      { name: "Keys", index: 3 },
    ]);
  });
  it("loops unless the scene says not to", () => {
    expect(build().loop).toBe(true);
    expect(build({ ...SCENE, loop: false }).loop).toBe(false);
  });
  it("refuses a scene with no steps, or one that does not start on a frame", () => {
    expect(() => build({ ...SCENE, steps: [] })).toThrow(
      "motion: scene one must start with a step that shows a frame.",
    );
    expect(() => build({ ...SCENE, steps: [{ do: "wait" }] })).toThrow(
      "must start with a step that shows a frame",
    );
  });
});

describe("locateTime", () => {
  it("finds the step a time falls in, and how far into it", () => {
    const timeline = build();
    expect(locateTime(timeline, 0)).toEqual({ index: 0, progress: 0 });
    expect(locateTime(timeline, 500)).toEqual({ index: 0, progress: 0.5 });
    expect(locateTime(timeline, 1000)).toEqual({ index: 1, progress: 0 });
    expect(locateTime(timeline, 1100)).toEqual({ index: 1, progress: 0.25 });
  });
  it("gives the end of the last step for a time past the end", () => {
    const timeline = build();
    expect(locateTime(timeline, timeline.total + 5000)).toEqual({
      index: 5,
      progress: 1,
    });
  });
});

describe("findKeyframe", () => {
  it("finds the frame a step is drawn on", () => {
    const timeline = build();
    expect([0, 1, 2, 3, 4, 5].map((at) => findKeyframe(timeline, at))).toEqual([
      0, 0, 0, 3, 3, 3,
    ]);
  });
});

describe("stepKeyframe", () => {
  it("goes forward to the next keyframe, and round to the first", () => {
    const timeline = build();
    expect(stepKeyframe(timeline, 1, 1)).toBe(3);
    expect(stepKeyframe(timeline, 4, 1)).toBe(0);
  });
  it("goes back to the frame an interaction started from, then to the one before, and round to the last", () => {
    const timeline = build();
    expect(stepKeyframe(timeline, 4, -1)).toBe(3);
    expect(stepKeyframe(timeline, 3, -1)).toBe(0);
    expect(stepKeyframe(timeline, 0, -1)).toBe(3);
  });
});

describe("advanceClock", () => {
  it("moves the clock on by the time that passed, times the speed", () => {
    const timeline = build();
    expect(advanceClock(timeline, 100, 16, 1)).toEqual({
      clock: 116,
      ended: false,
      looped: false,
    });
    expect(advanceClock(timeline, 100, 16, 2).clock).toBe(132);
  });
  it("takes no more than a short step of a long time", () => {
    expect(advanceClock(build(), 100, 5000, 1).clock).toBe(164);
  });
  it("does not go back when less than no time passed, as on a first tick stamped before the clock was read", () => {
    expect(advanceClock(build(), 100, -40, 1).clock).toBe(100);
    expect(advanceClock(build(), 0, -1300, 2).clock).toBe(0);
  });
  it("starts a scene that loops again at its end, and says so", () => {
    const timeline = build();
    expect(advanceClock(timeline, timeline.total - 1, 16, 1)).toEqual({
      clock: 0,
      ended: false,
      looped: true,
    });
  });
  it("ends a scene that does not loop just before its end, and says so", () => {
    const timeline = build({ ...SCENE, loop: false });
    expect(advanceClock(timeline, timeline.total - 1, 16, 1)).toEqual({
      clock: timeline.total - 1,
      ended: true,
      looped: false,
    });
  });
});
