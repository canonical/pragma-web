import type { LensEntry } from "../lens/index.js";

/**
 * The lenses whose label contains every word of `query`, ignoring case, in
 * the order given. An empty query keeps them all.
 */
export default function filterLenses(
  lenses: readonly LensEntry[],
  query: string,
): readonly LensEntry[] {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);

  return lenses.filter(({ label }) => {
    const text = label.toLocaleLowerCase();

    return words.every((word) => text.includes(word));
  });
}
