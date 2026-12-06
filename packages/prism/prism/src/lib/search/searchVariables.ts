import type { PrismSearchQuery } from "../searchQuery/index.js";

/** How many things one search shows, in the palette and on the search page. */
export const SEARCH_LIMIT = 20;

/**
 * The search query's variables for what the reader typed, the same for the
 * palette, the search page and a route's `warm`, so all three share one
 * answer in the store. `undefined` when there is nothing to search for.
 */
export default function searchVariables(
  query: string,
): PrismSearchQuery["variables"] | undefined {
  const text = query.trim();

  return text ? { text, first: SEARCH_LIMIT } : undefined;
}
