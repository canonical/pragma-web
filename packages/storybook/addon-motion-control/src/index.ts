/**
 * A Storybook addon for `@canonical/motion-control` scenes. Its panel plays, pauses, steps and scrubs the
 * scene shown in a story, changes its speed and whether it loops, and records it as a GIF or a video; its
 * lint panel checks the story's casts; its toolbar sets reduced motion and whether scenes work only near the
 * viewport for every scene of the story. Stories need nothing of their own: the addon's preview wraps each
 * of them in `withMotionControl`, which reaches the scenes through `MotionProvider` from
 * `@canonical/react-motion-control`.
 *
 * What a story may set is public: the two globals of the toolbar, by `KEY_REDUCED_MOTION` and `KEY_LAZY`,
 * and `parameters.motionControl.disable`, by `PARAM_KEY`. The messages between the preview and the manager
 * are the addon's own.
 *
 * @module
 */

export { KEY_LAZY, KEY_REDUCED_MOTION, PARAM_KEY } from "./constants.js";
export type {
  LazySetting,
  MotionGlobals,
  ReducedMotionSetting,
} from "./lib/index.js";
export { withMotionControl } from "./lib/index.js";
