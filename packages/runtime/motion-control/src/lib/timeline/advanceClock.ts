import { MAX_TICK } from "./constants.js";
import type { Ticked, Timeline } from "./types.js";

/**
 * Moves a scene's clock on by the time that passed since it was last moved.
 *
 * A tab that was in the background reports a long time at once; no more than a short step is taken of it, so a
 * scene carries on from where it was seen and does not jump.
 * A first tick can report a time before the clock was read, since a browser stamps a painted frame with the
 * time the frame began; the clock never goes back for it.
 *
 * @param timeline - The scene laid out in time.
 * @param clock - The time before, in milliseconds from the start.
 * @param passed - The time that passed, in milliseconds. Less than none counts as none.
 * @param speed - How many times faster than written the scene plays.
 * @returns The time after. At the end a scene that loops is at its start again; one that does not has ended,
 * and stays just before its end.
 */
export default function advanceClock(
  timeline: Timeline,
  clock: number,
  passed: number,
  speed: number,
): Ticked {
  const next = clock + Math.max(0, Math.min(MAX_TICK, passed)) * speed;
  if (next < timeline.total) {
    return { clock: next, ended: false, looped: false };
  }
  return timeline.loop
    ? { clock: 0, ended: false, looped: true }
    : { clock: timeline.total - 1, ended: true, looped: false };
}
