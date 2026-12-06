// What the preview and the package's entry need. The manager imports its panels and toolbar from their own
// folders, so its bundle holds no preview code.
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
} from "./types.js";
export { default as withMotionControl } from "./withMotionControl.js";
