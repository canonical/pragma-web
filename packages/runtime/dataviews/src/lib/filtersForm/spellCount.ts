import type { DataViewsMessages } from "../messages/index.js";
import type { Count } from "../result/index.js";

/** What a facet that answers counts of a value it does not list. */
const NO_RECORDS: Count = Object.freeze({ kind: "exact", value: 0 });

/**
 * How many records a facet counts for one value, in words: none for a value
 * it does not list, and null where the source could not count. Pure.
 *
 * @param count - The count the facet gives the value, if any.
 * @param messages - The root's messages.
 * @returns The words, or null.
 */
export default function spellCount(
  count: Count | undefined,
  messages: Pick<DataViewsMessages, "facetCount">,
): string | null {
  const known = count ?? NO_RECORDS;
  return known.kind === "unknown" ? null : messages.facetCount(known);
}
