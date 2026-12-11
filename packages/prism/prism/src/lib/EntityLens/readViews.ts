import { VIEW_KEY } from "./constants.js";
import type { EntityViewEntry, EntityViews } from "./types.js";

/**
 * The views of an entity lens, in the order they were declared. A key must
 * start with a letter, which also keeps that order: an object lists keys
 * that read as integers before the others, so such a key would move ahead of
 * the home view.
 *
 * @throws When there is no view, or a key is empty or not lower case
 *   letters, digits and hyphens starting with a letter.
 */
export default function readViews(
  name: string,
  views: EntityViews,
): readonly EntityViewEntry[] {
  const entries = Object.entries(views);

  if (entries.length === 0) {
    throw new Error(`The entity lens "${name}" has no views.`);
  }

  for (const [key] of entries) {
    if (!VIEW_KEY.test(key)) {
      throw new Error(
        `The entity lens "${name}" has a view "${key}": a view's key starts with a lower-case letter and holds only lower-case letters, digits and hyphens.`,
      );
    }
  }

  return entries;
}
