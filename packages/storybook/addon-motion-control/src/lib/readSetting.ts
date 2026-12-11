import { GLOBAL_KEY, REDUCED_MOTION_SETTINGS } from "../constants.js";
import type { MotionControlGlobals, MotionControlSetting } from "./types.js";

/**
 * Reads the addon's setting from Storybook's globals.
 *
 * @param globals - Storybook's globals, among which the addon's, or nothing yet.
 * @returns The setting the addon's global holds. Nothing set when the global is left out, holds anything but
 * the fields of a setting, or holds a reduced motion the addon does not have, as a link written by hand may.
 */
export default function readSetting(
  globals: MotionControlGlobals = {},
): MotionControlSetting {
  const held: unknown = globals[GLOBAL_KEY];
  if (typeof held !== "object" || held === null) return {};
  const { reducedMotion } = held as MotionControlSetting;
  return REDUCED_MOTION_SETTINGS.some((known) => known === reducedMotion)
    ? { reducedMotion }
    : {};
}
