import type { Query } from "../query/index.js";
import type { AnswerState } from "../store/index.js";
import type { DisplayStatus } from "./types.js";
/**
 * What the table says instead of its rows or above them, or null when the
 * rows speak for themselves. Decided once, from the query and the answer
 * of one commit, so every binding says the same thing.
 *
 * The cases stay distinct so the table never says "no results" about a
 * collection it failed to read, or "no data" about a query that simply
 * matched nothing. Retained rows keep rendering: rows an earlier query
 * produced are shown as stale under the reason the current one failed, and
 * rows that still answer the query, whose refresh failed, are shown under
 * that reason too — saying nothing there would hide the failure entirely.
 * The coordinator has already told the two apart; this reads its answer.
 * A refused query — a followed link's clause that would have narrowed it,
 * or a query the source cannot execute — is `refused` with no rows, for
 * nothing ran; `failed` means execution failed. A link's refusal keeps any
 * rows shown as `stale`, so nothing wider than the link asked for runs. A
 * forbidden request is `no-access`, with no reason, whatever rows there
 * were: the core has already withdrawn them.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function resolveDisplayStatus(query: Pick<Query, "slice">, answer: Pick<AnswerState<object>, "result" | "resultMatchesQuery">): DisplayStatus | null;
