import type { MotionSceneProps } from "../MotionScene/index.js";

/**
 * Props for `MotionHint`: those of `MotionScene`, without the choice of what shows beside the screen, which a
 * hint makes itself.
 */
export type MotionHintProps = Omit<MotionSceneProps, "show" | "titlePlace">;
