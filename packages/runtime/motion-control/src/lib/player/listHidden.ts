import { SECTION_PARTS } from "./constants.js";
import type { Shown } from "./types.js";

/**
 * Turns what a page asked to show into the classes that hide the rest of a figure.
 *
 * A section left out, or set to true, shows whole. A section set to false is hidden whole. A section given as
 * its parts hides each part set to false and shows the others.
 *
 * @param shown - What the page asked for; everything shows when left out.
 * @returns One class per hidden section or part, such as `mo-no-timeline` or `mo-no-speed`.
 */
export default function listHidden(shown: Shown = {}): string[] {
  return Object.entries(SECTION_PARTS).flatMap(([section, parts]) => {
    const asked = shown[section as keyof typeof SECTION_PARTS];
    if (asked === false) return [`mo-no-${section}`];
    if (asked === undefined || asked === true) return [];
    const choices = asked as Record<string, boolean | undefined>;
    return parts
      .filter((part) => choices[part] === false)
      .map((part) => `mo-no-${part}`);
  });
}
