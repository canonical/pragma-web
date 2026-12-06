import type { Setting } from "./lib/types.js";

export const ADDON_ID = "storybook-addon-motion-control";
export const PANEL_ID = `${ADDON_ID}/panel`;
export const LINT_PANEL_ID = `${ADDON_ID}/lint`;
export const TOOL_ID = `${ADDON_ID}/tool`;

/** The preview tells the manager where every scene of the story is, with a list of `SceneReport`. */
export const EVENT_SCENES = `${ADDON_ID}/scenes`;
/** The manager asks the preview to move a scene, with a `Command`. */
export const EVENT_COMMAND = `${ADDON_ID}/command`;
/** The manager asks the preview to tell it again where every scene is, as a panel that opens late needs. */
export const EVENT_REQUEST = `${ADDON_ID}/request`;
/** The preview tells the manager how far the recording of a scene is, with a `Recording`. */
export const EVENT_RECORDING = `${ADDON_ID}/recording`;

/** The global that sets whether the story's scenes play as cuts, for reduced motion. */
export const KEY_REDUCED_MOTION = "motionReducedMotion";
/** The global that sets whether the story's scenes work only near the viewport. */
export const KEY_LAZY = "motionLazy";

/** The settings of the toolbar: as the scene and the reader's system say, on for every scene, or off. */
export const SETTINGS: Setting[] = ["default", "on", "off"];

/** How long the preview gathers changes before it tells the manager, in milliseconds. */
export const REPORT_INTERVAL = 50;
