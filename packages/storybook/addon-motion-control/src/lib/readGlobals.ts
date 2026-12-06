import type { Shown } from "@canonical/motion-control/dom";
import { FRAME_PLAYER } from "../constants.js";
import type { MotionGlobals } from "./types.js";

/**
 * Reads the toolbar's globals as the settings a `MotionProvider` forces.
 *
 * @param globals - Storybook's globals, among which the toolbar's two, or nothing yet.
 * @returns `reducedMotion` true for `always` and false for `never`, `lazy` true for `near` and false for
 * `everywhere`, and nothing for a default, so each scene and the reader's system decide; and `show` hiding
 * each scene's own player unless the player in the frame is `shown`, when each scene shows what it says.
 */
export default function readGlobals(globals: MotionGlobals = {}): {
  reducedMotion?: boolean;
  lazy?: boolean;
  show?: Shown;
} {
  const { motionReducedMotion, motionLazy, motionFramePlayer } = globals;
  return {
    reducedMotion:
      motionReducedMotion === "always"
        ? true
        : motionReducedMotion === "never"
          ? false
          : undefined,
    lazy:
      motionLazy === "near"
        ? true
        : motionLazy === "everywhere"
          ? false
          : undefined,
    show: motionFramePlayer === "shown" ? undefined : FRAME_PLAYER,
  };
}
