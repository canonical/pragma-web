import type { Shown } from "@canonical/motion-control/dom";
import type { ReducedMotionSetting } from "./lib/types.js";

export const ADDON_ID = "storybook-addon-motion-control";
export const PANEL_ID = `${ADDON_ID}/panel`;
export const LINT_PANEL_ID = `${ADDON_ID}/lint`;
export const TOOL_ID = `${ADDON_ID}/tool`;

/** The story parameter that holds what a story asks of the addon: `parameters.motionControl.disable`. */
export const PARAM_KEY = "motionControl";
/** The global that holds the addon's setting: `globals.motionControl.reducedMotion` and `globals.motionControl.pose`. */
export const GLOBAL_KEY = "motionControl";

/**
 * The preview tells the manager what scenes the story has, with a list of `SceneReport`: whenever a scene comes,
 * goes or is laid out again, and when the manager starts listening.
 */
export const EVENT_SCENES = `${ADDON_ID}/scenes`;
/** The preview tells the manager where the scenes that moved are, with a list of `SceneTick`. */
export const EVENT_TICKS = `${ADDON_ID}/ticks`;
/** The manager asks the preview to move a scene, with a `Command`. */
export const EVENT_COMMAND = `${ADDON_ID}/command`;
/**
 * The manager says it listens, with a `Listening`, when a panel opens and again every `HEARTBEAT`; the preview
 * tells it of the scenes only while someone listens.
 */
export const EVENT_LISTEN = `${ADDON_ID}/listen`;
/** The manager says a listener has stopped, with its name. */
export const EVENT_RELEASE = `${ADDON_ID}/release`;
/** The preview says a story's bridge is in the page, so the manager forgets the last story and listens again. */
export const EVENT_READY = `${ADDON_ID}/ready`;
/**
 * The preview says it cannot reach the story's scenes: the `@canonical/react-motion-control` it has is older
 * than 0.51.0 and has no `MotionProvider`.
 */
export const EVENT_UNSUPPORTED = `${ADDON_ID}/unsupported`;
/** What the panel says when the preview cannot reach the story's scenes. */
export const NEEDS_PROVIDER =
  "The Motion panel needs @canonical/react-motion-control 0.51.0 or later, the first with MotionProvider.";
/** The preview tells the manager how far the recording of a scene is, with a `Recording`. */
export const EVENT_RECORDING = `${ADDON_ID}/recording`;

/** The settings of the toolbar's reduced motion: as the reader's system and the scene say, always, or never. */
export const REDUCED_MOTION_SETTINGS: ReducedMotionSetting[] = [
  "user",
  "always",
  "never",
];

/**
 * What a scene shows in the frame while the addon is on: its screen alone. The Motion panel is its player, and
 * names it and reads its caption, so the title's row, the caption's rows and the controls' row are all hidden.
 */
export const SCREEN_ONLY: Shown = {
  title: false,
  caption: false,
  timeline: false,
};

/**
 * The width from which Storybook lays the manager out for a desktop, as its own layout does; below it, the
 * addon panels are in a drawer that is only drawn while it is open.
 */
export const DESKTOP_QUERY = "(min-width: 600px)";

/** How long the preview gathers changes before it tells the manager, in milliseconds. */
export const REPORT_INTERVAL = 50;
/** How often a listening panel says it still listens, in milliseconds. */
export const HEARTBEAT = 2000;
/** How long the preview waits for a listener to say it still listens before it stops telling it, in milliseconds. */
export const LAPSE = 5000;
/** How far an arrow key moves the scrubber, in milliseconds. */
export const SCRUB_STEP = 250;
/** How much of the scene Page Up and Page Down move the scrubber. */
export const SCRUB_PAGE = 0.1;

/** The pose at the first frame of a scene, settled. */
export const POSE_START = "start";
/** The pose at the end of a scene: its last moment, with everything it did done. */
export const POSE_END = "end";
/** The pose a story that sets none is shown at while Chromatic snapshots it. */
export const CHROMATIC_POSE = POSE_END;
/**
 * How far into its step a frame is settled: at its very end, where it has come to full strength and the words
 * it types have all arrived, and just short of it, since the end of a step is the start of the next.
 */
export const SETTLED = 1 - 1e-6;
/** The class of the figure of a scene held at a pose, which the rules below hang on. */
export const POSED_CLASS = "motion-posed";
/** The attribute a figure carries once its scene is drawn at its pose, with the pose as its value. */
export const POSED_MARK = "data-motion-posed";
/** The attribute of the style element that holds the rules of a posed scene. */
export const POSE_RULES_MARK = "data-motion-pose-rules";
/**
 * The rules of a scene held at a pose, so that it is the same picture every time: nothing inside it moves by
 * itself (a transition does not run, an animation stands at its end, a caret does not blink), no symbol of an
 * interaction shows, and the frame in view is at full strength, as it is for reduced motion.
 */
export const POSE_RULES = `.${POSED_CLASS},.${POSED_CLASS} *,.${POSED_CLASS}::before,.${POSED_CLASS}::after,.${POSED_CLASS} *::before,.${POSED_CLASS} *::after{animation-delay:0s!important;animation-duration:0s!important;animation-iteration-count:1!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}
.${POSED_CLASS} .mo-layer{visibility:hidden!important}
.${POSED_CLASS} .mo-screen>[data-frame]{opacity:1!important}`;
