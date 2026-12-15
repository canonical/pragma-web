import type {
  AnswerState,
  PaginationCapabilities,
  Query,
} from "@canonical/dataviews-core";
import { resolvePagination } from "@canonical/dataviews-core/bindings";
import type { TimelineReach } from "../types.js";

/** No page sizes are offered: the timeline grows its window rather than choosing one. */
const NO_SIZES: readonly number[] = [];

/**
 * What the rows on screen say of the collection past the page, as the core's
 * pagination decides it: a later page exists by the page total, a lower
 * bound, the token the page handed back, the source's word or a full page.
 *
 * @param query - The query in force.
 * @param answer - The source's answer to it.
 * @param pagination - The source's pagination capabilities.
 * @returns Whether the rows are current, whether more exist, and how many.
 */
export default function readReach(
  query: Query,
  answer: Pick<AnswerState<object>, "result" | "resultMatchesQuery">,
  pagination: PaginationCapabilities,
): TimelineReach {
  const facts = resolvePagination(query, answer, pagination, NO_SIZES);
  return {
    current: answer.resultMatchesQuery,
    more: facts.hasNext,
    total: facts.total,
  };
}
