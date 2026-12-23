import { type Count, UNKNOWN_COUNT } from "../result/index.js";
import type { ResultGroupState } from "../store/index.js";

/**
 * The count of the records answering the applied query, as exactly as the
 * source counted them: null while a request is pending; unknown where the
 * result failed, counts nothing, or answers another query, as one kept
 * beside a failure or a withheld query does. The one reading of the count
 * the bar both shows and says. Pure.
 *
 * @param result - The state of the store's result.
 * @returns The count, or null while pending.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readAnswerCount(
  result: ResultGroupState<object>,
): Count | null {
  if (result.pendingRequestId !== null) return null;
  if (!result.resultMatchesQuery || result.outcome.status !== "ready") {
    return UNKNOWN_COUNT;
  }
  return result.outcome.counts?.matched ?? UNKNOWN_COUNT;
}
