import type { Scene } from "@canonical/motion-control/cast";
import type { ReactNode } from "react";
import type { UseMotionResult } from "../hooks/index.js";

/** What a `MotionProvider` hands to every scene below it. */
export interface MotionDefaults {
  /**
   * Whether every scene below plays as cuts for a reader who asked for reduced motion, unless a scene says so
   * itself. As the reader's `prefers-reduced-motion` says when left out here too.
   */
  reducedMotion?: boolean;
  /**
   * Whether every scene below works only near the viewport, unless a scene says so itself. On when left out
   * here too.
   */
  lazy?: boolean;
  /**
   * Called with a scene below and how it plays, once it is laid out in time and again whenever it moves on,
   * starts, stops, changes speed or changes whether it loops. What it is handed moves the scene: play, pause,
   * seek, stepKeyframe and cycleSpeed, with the timeline and the position they act on.
   */
  onMotion?: (scene: Scene, motion: UseMotionResult) => void;
}

/** Props for `MotionProvider`: the defaults it hands down, and the part of the page they reach. */
export interface MotionProviderProps extends MotionDefaults {
  /** The part of the page whose scenes take the defaults. */
  children: ReactNode;
}
