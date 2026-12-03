import { DEFAULT_CHARS, DEFAULT_CPS, MIN_TYPING } from "./constants.js";

/**
 * Says how long typing takes, in milliseconds.
 *
 * @param step - What is typed: its words, when the step gives them, and its speed.
 * @param chars - The number of characters, when the words come from the frame and not from the step.
 * @returns The duration, never shorter than the time a short word needs to be seen arriving.
 */
export default function measureTyping(
  step: { text?: string; cps?: number },
  chars?: number,
): number {
  const count = chars ?? step.text?.length ?? DEFAULT_CHARS;
  return Math.max(MIN_TYPING, count * (1000 / (step.cps ?? DEFAULT_CPS)));
}
