import { GLOBAL_KEY, REDUCED_MOTION_SETTINGS } from "../constants.js";
import type { MotionControlGlobals, MotionControlSetting } from "./types.js";

/**
 * Reads the addon's setting from Storybook's globals.
 *
 * @param globals - Storybook's globals, among which the addon's, or nothing yet.
 * @returns The setting the addon's global holds. Nothing set when the global is left out or holds anything but
 * the fields of a setting; a reduced motion the addon does not have, as a link written by hand may hold, and a
 * pose that is not a word are each left out.
 */
export default function readSetting(
  globals: MotionControlGlobals = {},
): MotionControlSetting {
  const held: unknown = globals[GLOBAL_KEY];
  if (typeof held !== "object" || held === null) return {};
  const reducedMotion = REDUCED_MOTION_SETTINGS.find(
    (known) => "reducedMotion" in held && known === held.reducedMotion,
  );
  const pose = "pose" in held ? held.pose : undefined;
  return {
    ...(reducedMotion !== undefined ? { reducedMotion } : {}),
    ...(typeof pose === "string" && pose !== "" ? { pose } : {}),
  };
}
