import type { Completion } from "../result/index.js";
import { type RowRecord } from "../rows/index.js";
import type { RequestCompleterConfig } from "./types.js";
/**
 * Create the provider's completion path: the one place a source's answer
 * becomes displayed rows.
 *
 * Only the pending request can publish: nothing is built for another, such
 * as a source's later delivery of a request already settled. The row model
 * is built before the coordinator publishes, so rows with an ambiguous
 * identity, or with a type the collection does not declare, fail the
 * request instead of replacing rows that can still be keyed and displayed;
 * those rows then report `refresh-failed`, or `stale` once the query has
 * moved on from the one they answer.
 *
 * @note Impure by design: a completion publishes the coordinator's state
 * and replaces the shared row model.
 */
export default function createRequestCompleter<TRow extends object = RowRecord>(config: RequestCompleterConfig<TRow>): (requestId: string, completion: Completion<TRow>) => boolean;
