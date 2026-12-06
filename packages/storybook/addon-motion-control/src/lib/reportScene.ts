import { listFrameNames, type Scene } from "@canonical/motion-control/cast";
import { assertPresent } from "@canonical/motion-control/dom";
import type { UseMotionResult } from "@canonical/react-motion-control";
import type { SceneReport } from "./types.js";

/**
 * Says what a scene of the story is, in a form the Storybook channel can carry to the manager. It changes only
 * when the scene is laid out again, so it is told only then.
 *
 * @param id - The name of this use of the scene.
 * @param scene - The scene's cast.
 * @param motion - The scene as `useMotion` plays it. Its timeline is laid out.
 * @returns The id, the cast, the names of the frames on the page, the short code of each frame that has one,
 * whether the scene plays as cuts and the timeline.
 */
export default function reportScene(
  id: string,
  scene: Scene,
  motion: UseMotionResult,
): SceneReport {
  const frames = Array.from(motion.screenRef.current?.children ?? []).map(
    (child) => ({
      id: (child as HTMLElement).dataset.frame,
      code: (child as HTMLElement).dataset.code,
    }),
  );
  return {
    id,
    scene,
    frames: listFrameNames(frames),
    codes: Object.fromEntries(
      frames.flatMap((frame) =>
        frame.id && frame.code ? [[frame.id, frame.code]] : [],
      ),
    ),
    reduced: motion.reducedMotion,
    timeline: assertPresent(motion.timeline, "the scene's timeline"),
  };
}
