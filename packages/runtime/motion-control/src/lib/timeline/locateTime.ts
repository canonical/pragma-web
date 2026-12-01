import type { Position, Timeline } from "./types.js";

/**
 * Finds the step a time falls in, and how far into it.
 *
 * @param timeline - The scene laid out in time.
 * @param time - In milliseconds from the start. Past the end, the end of the last step is given.
 * @returns The step and the progress within it.
 */
export default function locateTime(timeline: Timeline, time: number): Position {
  const last = timeline.durations.length - 1;
  let index = 0;
  let rest = time;
  while (index < last && rest >= (timeline.durations[index] as number)) {
    rest -= timeline.durations[index] as number;
    index += 1;
  }
  return {
    index,
    progress: Math.min(1, rest / (timeline.durations[index] as number)),
  };
}
