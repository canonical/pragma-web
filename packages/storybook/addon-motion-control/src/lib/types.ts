import type { Scene } from "@canonical/motion-control/cast";
import type { Position, Timeline } from "@canonical/motion-control/timeline";

/** A setting of the toolbar: left to the scene and the reader's system, on for every scene, or off. */
export type Setting = "default" | "on" | "off";

/** The two files a scene records to. */
export type RecordFormat = "gif" | "mp4";

/** Where a scene of the story is and how it plays, as the preview tells the manager. */
export interface SceneReport {
  /** The scene's cast. */
  scene: Scene;
  /** The names the frames on the page answer to, by `data-frame` and `data-code`. */
  frames: string[];
  /** The scene laid out in time. */
  timeline: Timeline;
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
}

/** What the manager asks the preview to do to a scene, named by its id. */
export type Command =
  | { id: string; type: "play" | "pause" | "speed" }
  | { id: string; type: "step"; direction: 1 | -1 }
  | { id: string; type: "seek"; time: number }
  | { id: string; type: "record"; format: RecordFormat };

/** How far the recording of a scene is, as the preview tells the manager. */
export interface Recording {
  /** The id of the scene. */
  id: string;
  /** How much of it is recorded, from 0 to 1; 1 once the file is handed over or the recording failed. */
  progress: number;
  /** Why the recording failed, when it did. */
  error?: string;
}
