import { CHROMATIC_POSE } from "../constants.js";
import detectChromatic from "./detectChromatic.js";
import readSetting from "./readSetting.js";
import type { MotionControlGlobals } from "./types.js";

/**
 * Reads the pose the scenes of a story are held at. A pose the addon's global sets holds wherever the story is
 * shown: in Storybook, in portable stories and in a test. While Chromatic takes its snapshot, a story that
 * sets none is held at its end, so a scene is never caught at whatever moment it had played to.
 *
 * @param globals - Storybook's globals, among which the addon's, or nothing yet.
 * @param chromatic - Whether Chromatic is taking a snapshot of the page; asked of the page when left out.
 * @returns `start`, `end` or a frame's name, or nothing for a story whose scenes play.
 */
export default function readPose(
  globals?: MotionControlGlobals,
  chromatic: boolean = detectChromatic(),
): string | undefined {
  return readSetting(globals).pose ?? (chromatic ? CHROMATIC_POSE : undefined);
}
