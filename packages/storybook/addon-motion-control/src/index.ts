/**
 * A Storybook addon for `@canonical/motion-control` scenes. Its panel plays, pauses, steps and scrubs the
 * scene shown in a story, changes its speed and whether it loops, and records it as a GIF or a video; its
 * lint panel checks the story's casts; its toolbar sets reduced motion, whether scenes work only near the
 * viewport and whether each scene shows its own player in the frame, for every scene of the story. The panel is
 * a scene's player, so a scene's own controls and menu are hidden in the frame unless the toolbar shows them. Stories need nothing of their own: the addon's preview wraps each
 * of them in `withMotionControl`, which reaches the scenes through `MotionProvider` from
 * `@canonical/react-motion-control`.
 *
 * What a story may set is public: the three globals of the toolbar, by `KEY_REDUCED_MOTION`, `KEY_LAZY` and
 * `KEY_FRAME_PLAYER`, and `parameters.motionControl.disable`, by `PARAM_KEY`. The messages between the preview
 * and the manager are the addon's own.
 *
 * @module
 */

export {
  KEY_FRAME_PLAYER,
  KEY_LAZY,
  KEY_REDUCED_MOTION,
  PARAM_KEY,
} from "./constants.js";
export type {
  FramePlayerSetting,
  LazySetting,
  MotionGlobals,
  ReducedMotionSetting,
} from "./lib/index.js";
export { withMotionControl } from "./lib/index.js";
