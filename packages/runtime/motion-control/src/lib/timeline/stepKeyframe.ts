import findKeyframe from "./findKeyframe.js";
import type { Timeline } from "./types.js";

/**
 * Says which keyframe is next or previous from a step.
 *
 * @param timeline - The scene laid out in time.
 * @param at - The step in view.
 * @param direction - 1 for the next frame of the sequence, -1 for the previous one. Going back from the middle
 * of an interaction returns first to the frame it started from. Both wrap at the ends.
 * @returns The index of the keyframe to go to.
 */
export default function stepKeyframe(
  timeline: Timeline,
  at: number,
  direction: 1 | -1,
): number {
  const { keyframes } = timeline;
  const current = findKeyframe(timeline, at);
  const position = keyframes.indexOf(current);
  if (direction > 0) {
    return keyframes[(position + 1) % keyframes.length] as number;
  }
  return at !== current ? current : (keyframes.at(position - 1) as number);
}
