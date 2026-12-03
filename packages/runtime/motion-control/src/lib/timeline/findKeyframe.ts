import type { Timeline } from "./types.js";

/**
 * Finds the frame a step is drawn on: the last keyframe at or before it.
 *
 * @param timeline - The scene laid out in time. Its first step is a keyframe, so every step has one.
 * @param index - The step.
 * @returns The index of the keyframe.
 */
export default function findKeyframe(
  timeline: Timeline,
  index: number,
): number {
  return timeline.keyframes.findLast((keyframe) => keyframe <= index) as number;
}
