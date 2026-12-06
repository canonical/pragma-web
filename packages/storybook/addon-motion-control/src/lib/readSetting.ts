import { GLOBAL_KEY } from "../constants.js";
import type { MotionControlGlobals, MotionControlSetting } from "./types.js";

/**
 * Reads the addon's setting from Storybook's globals.
 *
 * @param globals - Storybook's globals, among which the addon's, or nothing yet.
 * @returns The setting the addon's global holds. Nothing set when the global is left out or holds anything but
 * the fields of a setting, as a word from a link written by hand does.
 */
export default function readSetting(
  globals: MotionControlGlobals = {},
): MotionControlSetting {
  const held: unknown = globals[GLOBAL_KEY];
  return typeof held === "object" && held !== null && !Array.isArray(held)
    ? held
    : {};
}
