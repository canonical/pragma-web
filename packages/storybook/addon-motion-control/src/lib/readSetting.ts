import type { Setting } from "./types.js";

/**
 * Reads a setting of the toolbar as the value a scene option takes.
 *
 * @param setting - The global as Storybook holds it: one of the settings, or nothing yet.
 * @returns `true` for on, `false` for off, and nothing for the default, so the scene and the reader's system
 * decide.
 */
export default function readSetting(setting: unknown): boolean | undefined {
  if (setting === ("on" satisfies Setting)) return true;
  if (setting === ("off" satisfies Setting)) return false;
  return undefined;
}
