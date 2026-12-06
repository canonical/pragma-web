import type { Timeline } from "@canonical/motion-control/timeline";
import { describe, expect, it } from "vitest";
import readTime from "./readTime.js";

const TIMELINE = {
  starts: [0, 800, 1400],
  durations: [800, 600, 1200],
} as Timeline;

describe("readTime", () => {
  it("reads the start of a step, and how far into it", () => {
    expect(readTime(TIMELINE, { index: 0, progress: 0 })).toBe(0);
    expect(readTime(TIMELINE, { index: 1, progress: 0.5 })).toBe(1100);
    expect(readTime(TIMELINE, { index: 2, progress: 1 })).toBe(2600);
  });
});
