import { DEFAULT_HOLD, DURATIONS } from "./constants.js";
import measureTyping from "./measureTyping.js";
import type { Step } from "./types.js";

/**
 * Says how long one step lasts, in milliseconds.
 *
 * A frame lasts its hold, after any typing. Typing lasts as long as its words. Any other interaction lasts
 * its `ms`, or the usual time of its kind.
 *
 * @param step - The step.
 * @param chars - The number of characters typed, when the words come from the frame.
 * @returns The duration.
 */
export default function measureStep(step: Step, chars?: number): number {
  if ("frame" in step) {
    return (
      (step.hold ?? DEFAULT_HOLD) + (step.type ? measureTyping(step, chars) : 0)
    );
  }
  if (step.do === "type") return measureTyping(step, chars);
  return step.ms ?? DURATIONS[step.do];
}
