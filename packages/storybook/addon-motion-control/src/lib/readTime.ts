import type { Position, Timeline } from "@canonical/motion-control/timeline";

/**
 * Reads the time a position stands at.
 *
 * @param timeline - The scene laid out in time.
 * @param position - A step of it, and how far into it.
 * @returns The time from the start of the scene, in milliseconds.
 */
export default function readTime(
  timeline: Timeline,
  position: Position,
): number {
  const { index, progress } = position;
  return (
    (timeline.starts.at(index) as number) +
    progress * (timeline.durations.at(index) as number)
  );
}
