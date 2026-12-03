import type { Step } from "../cast/index.js";

/** A scene laid out in time: how long each step lasts, where each starts, and which steps are frames. */
export interface Timeline {
  /** The steps of the scene, in order. */
  steps: Step[];
  /** How many characters each step types; 0 for a step that types nothing. */
  chars: number[];
  /** How long each step lasts, in milliseconds. */
  durations: number[];
  /** When each step starts, in milliseconds from the start of the scene. */
  starts: number[];
  /** How long the scene lasts, in milliseconds. */
  total: number;
  /** The indices of the steps that show a frame. */
  keyframes: number[];
  /** The chapters of the scene: each one's name and the step it opens with. */
  chapters: { name: string; index: number }[];
  /** Whether the scene starts again when it ends. */
  loop: boolean;
}

/** A place in a scene: a step, and how far into it. */
export interface Position {
  /** The step. */
  index: number;
  /** How far into the step, from 0 to 1. */
  progress: number;
}

/** A clock after it was moved on. */
export interface Ticked {
  /** The time, in milliseconds from the start of the scene. */
  clock: number;
  /** Whether the scene reached its end and does not start again. */
  ended: boolean;
  /** Whether the scene reached its end and started again. */
  looped: boolean;
}
