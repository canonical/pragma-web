// What the preview and the package's entry need. The manager imports its panels and toolbar from their own
// folders, so its bundle holds no preview code.
export type {
  FramePlayerSetting,
  LazySetting,
  MotionGlobals,
  ReducedMotionSetting,
} from "./types.js";
export { default as withMotionControl } from "./withMotionControl.js";
