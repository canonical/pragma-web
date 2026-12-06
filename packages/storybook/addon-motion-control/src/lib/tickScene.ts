import { assertPresent } from "@canonical/motion-control/dom";
import type { UseMotionResult } from "@canonical/react-motion-control";
import readTime from "./readTime.js";
import type { SceneTick } from "./types.js";

/**
 * Says where a scene is and how it plays, small enough to tell the manager many times a second.
 *
 * @param id - The name of this use of the scene.
 * @param motion - The scene as `useMotion` plays it. Its timeline is laid out.
 * @returns The id, the position and the time, whether it plays, its speed, whether it loops and the step that
 * waits for the reader, when one does.
 */
export default function tickScene(
  id: string,
  motion: UseMotionResult,
): SceneTick {
  const timeline = assertPresent(motion.timeline, "the scene's timeline");
  return {
    id,
    position: motion.position,
    time: readTime(timeline, motion.position),
    playing: motion.playing,
    speed: motion.speed,
    loop: motion.loop,
    ...(motion.awaiting === undefined ? {} : { awaiting: motion.awaiting }),
  };
}
