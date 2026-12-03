import checkScene from "./checkScene.js";
import type { CheckResult } from "./types.js";

/**
 * Checks a list of scenes without a browser.
 *
 * Errors are things the player cannot play: a frame that does not exist, a step that is neither a frame nor an
 * interaction, an id used twice. Warnings are things a reviewer would question: an interaction whose effect is
 * never shown, a scene far from its intended length. A selector that matches nothing cannot be found here,
 * since that needs the frames themselves: the player's `audit` finds those in a browser.
 *
 * @param casts - The scenes, as read from a file: nothing about them is taken for granted.
 * @param frameNames - The names of the frames that exist. Leave out to skip checking frame names.
 * @returns What cannot be played, and what a reviewer would question, as sentences.
 */
export default function checkCasts(
  casts: unknown,
  frameNames?: Iterable<string>,
): CheckResult {
  if (!Array.isArray(casts)) {
    return { errors: ["The casts must be a list of scenes."], warnings: [] };
  }
  const names = frameNames ? new Set(frameNames) : undefined;
  const errors: string[] = [];
  const warnings: string[] = [];
  const seen = new Set<unknown>();
  casts.forEach((scene, index) => {
    const found = checkScene(scene, index + 1, names);
    errors.push(...found.errors);
    warnings.push(...found.warnings);
    const id = (scene as { id?: unknown } | null)?.id;
    if (id != null && seen.has(id)) {
      errors.push(`scene ${String(id)}: this id is used twice.`);
    }
    seen.add(id);
  });
  return { errors, warnings };
}
