import type { Words } from "@canonical/motion-control/dom";
import type { UseMotionResult } from "../../../hooks/index.js";

/** Props for the controls' row of a scene. */
export interface ControlsProps {
  /** The scene as `useMotion` plays it. */
  motion: UseMotionResult;
  /** The words of the panel. */
  words: Words;
}
