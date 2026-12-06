import type { Scene } from "@canonical/motion-control/cast";
import type { Position, Timeline } from "@canonical/motion-control/timeline";

/** The toolbar's reduced motion: as the reader's system and the scene say, always as cuts, or never. */
export type ReducedMotionSetting = "user" | "always" | "never";

/** The addon's setting, as its global holds it. */
export interface MotionControlSetting {
  /**
   * Whether every motion-control scene of the story plays as cuts, as a reader who asked for reduced motion
   * sees it: `"always"`, `"never"`, or `"user"`, as the reader's system and each scene say. `"user"` when left
   * out.
   */
  reducedMotion?: ReducedMotionSetting;
}

/**
 * The addon's global, as a story's `globals` or a preview's `initialGlobals` sets it:
 * `globals: { motionControl: { reducedMotion: "always" } }`. Other addons' globals go beside it.
 */
export interface MotionControlGlobals {
  /** The addon's setting. A story that sets it shows its scenes that way, and locks the toolbar's control. */
  motionControl?: MotionControlSetting;
  /** What other addons hold, as in Storybook's own `Globals`. */
  [name: string]: unknown;
}

/**
 * The addon's story parameter: `parameters: { motionControl: { disable: true } }`. Other addons' parameters go
 * beside it.
 */
export interface MotionControlParameters {
  /** What a story, a component or a preview asks of the addon. */
  motionControl?: {
    /** Whether the addon is off: its panels and its toolbar control are gone, and the scenes are left alone. */
    disable?: boolean;
  };
  /** What other addons read, as in Storybook's own `Parameters`. */
  [name: string]: unknown;
}

/** The two files a scene records to. */
export type RecordFormat = "gif" | "mp4";

/** A scene of the story, as the preview tells the manager when it comes or is laid out again. */
export interface SceneReport {
  /** The name of this use of the scene, so two uses of one cast are two reports. */
  id: string;
  /** The scene's cast. */
  scene: Scene;
  /** The names the frames on the page answer to, by `data-frame` and `data-code`. */
  frames: string[];
  /** The short code of each frame on the page that has one, by the frame's name. */
  codes: Record<string, string>;
  /** Whether the scene plays as cuts, for reduced motion, whoever decided it. */
  reduced: boolean;
  /** The scene laid out in time. */
  timeline: Timeline;
}

/** Where a scene is and how it plays, as the preview tells the manager whenever it changes. */
export interface SceneTick {
  /** The name of this use of the scene. */
  id: string;
  /** The step in view, and how far into it. */
  position: Position;
  /** The time from the start of the scene, in milliseconds. */
  time: number;
  /** Whether the scene is playing. */
  playing: boolean;
  /** How many times faster than written it plays. */
  speed: number;
  /** Whether it starts again at its end. */
  loop: boolean;
  /** The step that waits for the reader to do it on the frame, when one does. */
  awaiting?: number;
}

/** What the manager asks the preview to do to a scene, named by its id. */
export type Command =
  | { id: string; type: "play" | "pause" | "speed" | "cancel" }
  | { id: string; type: "step"; direction: 1 | -1 }
  | { id: string; type: "seek"; time: number }
  | { id: string; type: "loop"; on: boolean }
  | { id: string; type: "record"; format: RecordFormat };

/**
 * Why a recording stops before its end: the reader cancelled it, which leaves the scene where it was before, or
 * the scene was laid out again or went, which leaves the scene alone, since the moment it was at is no more.
 */
export type RecordStop = "cancel" | "relayout" | "gone";

/** How far the recording of a scene is, as the preview tells the manager. */
export interface Recording {
  /** The id of the scene. */
  id: string;
  /** How much of it is recorded, from 0 to 1. */
  progress: number;
  /** How it ended, once it has: the file was saved, the reader cancelled it, or it failed. */
  outcome?: "saved" | "cancelled" | "failed";
  /** Why the recording failed, when it did. */
  error?: string;
}

/** Who listens to the preview, as the manager says it. */
export interface Listening {
  /** The listener's name, so one listener stopping leaves the others. */
  listener: string;
  /** Whether the listener wants to hear where the scenes are as they play, or only what scenes there are. */
  ticks: boolean;
}

/** What the check of a story's casts found. */
export interface Lint {
  /** The lines the command-line checker prints: each warning, each error, then one line that counts. */
  lines: string[];
  /** How many errors. */
  errors: number;
  /** How many warnings. */
  warnings: number;
}
