import type { Scene } from "@canonical/motion-control/cast";
import type { Position, Timeline } from "@canonical/motion-control/timeline";

/** The toolbar's reduced motion: as the reader's system and the scene say, always as cuts, or never. */
export type ReducedMotionSetting = "user" | "always" | "never";

/** The toolbar's place to play: as each scene says, only near the viewport, or everywhere. */
export type LazySetting = "scene" | "near" | "everywhere";

/** The toolbar's player in the frame: hidden, so the Motion panel is the scene's one player, or shown as well. */
export type FramePlayerSetting = "hidden" | "shown";

/** The globals the toolbar sets, each on its own so a story can set one and leave the other to the toolbar. */
export interface MotionGlobals {
  /** Whether every scene plays as cuts, for reduced motion. As the reader's system and the scene say when left out. */
  motionReducedMotion?: ReducedMotionSetting;
  /** Whether every scene works only near the viewport. As each scene says when left out. */
  motionLazy?: LazySetting;
  /** Whether every scene shows its own player in the frame. Hidden when left out: the Motion panel is its player. */
  motionFramePlayer?: FramePlayerSetting;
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
