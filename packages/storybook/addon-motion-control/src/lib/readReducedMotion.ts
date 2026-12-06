import { GLOBAL_KEY } from "../constants.js";
import type { MotionControlGlobals } from "./types.js";

/**
 * Reads the addon's global as the reduced motion a `MotionProvider` forces.
 *
 * @param globals - Storybook's globals, among which the addon's, or nothing yet.
 * @returns True for `always` and false for `never`; nothing for `user`, or before the global is set, so each
 * scene and the reader's system decide.
 */
export default function readReducedMotion(
  globals: MotionControlGlobals = {},
): boolean | undefined {
  const setting = globals[GLOBAL_KEY]?.reducedMotion;
  return setting === "always" ? true : setting === "never" ? false : undefined;
}
