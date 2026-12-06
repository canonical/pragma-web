/**
 * A Storybook addon for `@canonical/motion-control` scenes. Its panel plays, pauses, steps and scrubs the
 * scene shown in a story, changes its speed and whether it loops, and records it as a GIF or a video; its
 * lint panel checks the story's casts; its toolbar sets reduced motion and whether scenes work only near the
 * viewport for every scene of the story. Stories need nothing of their own: the addon's preview wraps each
 * of them in `withMotionControl`, which reaches the scenes through `MotionProvider` from
 * `@canonical/react-motion-control`.
 *
 * @module
 */

export {
  ADDON_ID,
  EVENT_COMMAND,
  EVENT_LISTEN,
  EVENT_READY,
  EVENT_RECORDING,
  EVENT_RELEASE,
  EVENT_SCENES,
  EVENT_TICKS,
  GLOBAL_KEY,
  PARAM_KEY,
} from "./constants.js";
export type {
  Command,
  LazySetting,
  Listening,
  MotionGlobals,
  RecordFormat,
  Recording,
  ReducedMotionSetting,
  SceneReport,
  SceneTick,
} from "./lib/index.js";
export { withMotionControl } from "./lib/index.js";
