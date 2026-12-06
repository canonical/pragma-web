import { listFrameNames, type Scene } from "@canonical/motion-control/cast";
import { assertPresent } from "@canonical/motion-control/dom";
import type { UseMotionResult } from "@canonical/react-motion-control";
import readTime from "./readTime.js";
import type { SceneReport } from "./types.js";

/**
 * Says where a scene is and how it plays, in a form the Storybook channel can carry to the manager.
 *
 * @param scene - The scene's cast.
 * @param motion - The scene as `useMotion` plays it. Its timeline is laid out.
 * @returns The cast, the names of the frames on the page, the timeline, the position and the time, and how
 * it plays.
 */
export default function reportScene(
  scene: Scene,
  motion: UseMotionResult,
): SceneReport {
  const timeline = assertPresent(motion.timeline, "the scene's timeline");
  const frames = Array.from(motion.screenRef.current?.children ?? []).map(
    (child) => ({
      id: (child as HTMLElement).dataset.frame,
      code: (child as HTMLElement).dataset.code,
    }),
  );
  return {
    scene,
    frames: listFrameNames(frames),
    timeline,
    position: motion.position,
    time: readTime(timeline, motion.position),
    playing: motion.playing,
    speed: motion.speed,
    loop: motion.loop,
  };
}
