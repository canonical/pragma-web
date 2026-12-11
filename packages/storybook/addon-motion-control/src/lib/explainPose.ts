import type { Scene } from "@canonical/motion-control/cast";
import type { Timeline } from "@canonical/motion-control/timeline";
import { POSE_END, POSE_START } from "../constants.js";
import listPoses from "./listPoses.js";

/**
 * Says why a scene cannot be shown at a pose that names none of its frames, as the story's failure and the
 * Motion lint panel both word it.
 *
 * @param scene - The scene's cast, for its id.
 * @param timeline - The scene laid out in time.
 * @param pose - The pose that names no frame the scene shows.
 * @returns One sentence that names the scene and the pose, and one that lists the poses the scene has.
 */
export default function explainPose(
  scene: Pick<Scene, "id">,
  timeline: Timeline,
  pose: string,
): string {
  const known = [POSE_START, ...listPoses(timeline).keys(), POSE_END];
  return `scene ${scene.id}: the pose "${pose}" names no frame the scene shows. Its poses are ${known.join(", ")}.`;
}
