import type { Count, DataViewsMessages } from "@canonical/dataviews-core";

/**
 * Spell a count as a chart shows it, in the part's words.
 *
 * @param count - The count, as the source gave it: exact, a lower bound, or
 * unknown.
 * @param messages - The words the chart speaks.
 * @returns The count's text; the words' `countUnknown` where the source
 * counted nothing.
 *
 * @experimental Private to the prototype chart, and may change with it.
 */
export default function spellCount(
  count: Count,
  messages: DataViewsMessages,
): string {
  return count.kind === "unknown"
    ? messages.countUnknown
    : messages.facetCount(count);
}
