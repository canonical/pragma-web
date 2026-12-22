import { type Query } from "../query/index.js";
import type { PaginationCapabilities } from "../source/index.js";
import type { AnswerState } from "../store/index.js";
import type { DisplayPagination } from "./types.js";
/**
 * What a pagination bar shows and offers for the query and the answer of one
 * commit, given how the source addresses its pages and the page sizes the
 * bar offers.
 *
 * The destinations are the ones the collection can actually reach. A source
 * that publishes an exact pageable count gets a last page; one that
 * publishes no count gets a Next offered only while the page is full, and no
 * invented last page. A count belongs to the query and page size that
 * produced it, not to the page: it holds while another page of the same
 * query loads, so the page select never cuts its own list short, and it
 * goes when the query or the size moves. Rows from an older query prove
 * nothing about the current one.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function resolvePagination(query: Query, answer: Pick<AnswerState<object>, "result" | "resultMatchesQuery">, pagination: PaginationCapabilities, sizes: readonly number[]): DisplayPagination;
