import type { Query } from "../query/index.js";
import type { ResultProblem } from "../result/index.js";
import type { ResultGroupState } from "../store/index.js";
import type { DisplayStatus } from "./types.js";

/** A problem that carries a reason to show; a forbidden request carries none. */
type ReasonedProblem = Exclude<ResultProblem, { readonly status: "forbidden" }>;

/** One problem as the reason shown above or in place of the rows. */
const describeProblem = (problem: ReasonedProblem): string => {
  switch (problem.status) {
    case "refused":
      return "issues" in problem
        ? problem.issues.map((issue) => issue.reason).join("; ")
        : problem.refusals.map((refusal) => refusal.reason).join("; ");
    case "failed":
      return problem.failure.reason;
  }
};

/**
 * What the table says instead of its rows or above them, or null when the
 * rows speak for themselves. Decided once, from the query and the result
 * of one commit, so every binding says the same thing. Read it again when
 * either state moves.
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
export default function resolveDisplayStatus(
  query: Pick<Query, "slice">,
  result: Pick<ResultGroupState<object>, "outcome" | "resultMatchesQuery">,
): DisplayStatus | null {
  const { outcome } = result;
  // No access withdraws every row, even rows kept from before: saying "you
  // do not have permission" over rows would contradict itself.
  if (outcome.problem?.status === "forbidden") {
    return { status: "no-access" };
  }
  const reason =
    outcome.problem === null ? null : describeProblem(outcome.problem);
  if (outcome.rows !== null && outcome.rows.length > 0) {
    if (reason === null) {
      return null;
    }
    return outcome.status === "stale"
      ? { status: "stale", reason }
      : { status: "refresh-failed", reason };
  }
  if (reason !== null) {
    return outcome.problem?.status === "refused"
      ? { status: "refused", reason }
      : { status: "failed", reason };
  }
  // No rows yet, or an earlier query's empty page: neither says anything
  // about the query now asked, so nothing is claimed until the source
  // answers it.
  if (outcome.rows === null || !result.resultMatchesQuery) {
    return { status: "pending" };
  }
  const filtered =
    query.slice.filter.length > 0 ||
    (query.slice.search !== null && query.slice.search !== "");
  return { status: filtered ? "no-results" : "no-data" };
}
