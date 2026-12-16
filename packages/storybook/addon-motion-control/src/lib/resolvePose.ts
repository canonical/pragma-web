import { assertPresent } from "@canonical/motion-control/dom";
import type { Timeline } from "@canonical/motion-control/timeline";
import { POSE_END, POSE_START, SETTLED } from "../constants.js";
import listPoses from "./listPoses.js";

/**
 * Finds the moment of a scene a pose names. A pose is never a time and never the middle of an interaction:
 *
 * - `start` is the scene's first frame, settled;
 * - `end` is the scene's last moment, where everything it did is done: the end of its last step;
 * - a frame's name is that frame, settled, the first time the scene shows it, and `name#2` the second time,
 *   as `listPoses` names them. `name#1` is the name alone, so a frame called `start` or `end` is `start#1`
 *   or `end#1`.
 *
 * A frame is settled at the end of its own step, after it has come in and the words it types have arrived,
 * and before the interaction that follows it begins.
 *
 * @param timeline - The scene laid out in time.
 * @param pose - `start`, `end` or a frame's name.
 * @returns The time to show, in milliseconds from the start of the scene, or nothing when the pose names no
 * frame the scene shows.
 */
export default function resolvePose(
  timeline: Timeline,
  pose: string,
): number | undefined {
  if (pose === POSE_END) return timeline.total;
  const index =
    pose === POSE_START ? 0 : listPoses(timeline).get(pose.replace(/#1$/, ""));
  if (index === undefined) return undefined;
  // The end of the last step is the end of the scene; the end of any other is the start of the next.
  if (index === timeline.steps.length - 1) return timeline.total;
  const start = assertPresent(timeline.starts.at(index), "the start of a step");
  const duration = assertPresent(
    timeline.durations.at(index),
    "the duration of a step",
  );
  return start + duration * SETTLED;
}
