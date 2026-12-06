import type { FrameStep } from "@canonical/motion-control/cast";
import type { Timeline } from "@canonical/motion-control/timeline";

/**
 * Lists the frames of a scene a pose can name, in the order the scene shows them. A frame goes by the name its
 * step calls it by; one the scene shows more than once goes by that name the first time, and by the name and
 * which time it is after that: `name#2` the second time. A frame that lasts no time is never seen, so it is
 * left out and not counted.
 *
 * @param timeline - The scene laid out in time.
 * @returns The step of each frame, by the pose that names it.
 */
export default function listPoses(timeline: Timeline): Map<string, number> {
  const times = new Map<string, number>();
  const poses = new Map<string, number>();
  for (const index of timeline.keyframes) {
    if (timeline.durations.at(index) === 0) continue;
    const { frame } = timeline.steps.at(index) as FrameStep;
    const time = (times.get(frame) ?? 0) + 1;
    times.set(frame, time);
    poses.set(time === 1 ? frame : `${frame}#${time}`, index);
  }
  return poses;
}
