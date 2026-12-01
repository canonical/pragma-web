import type { AnswerState, Count } from "@canonical/dataviews-core";
import { UNCOUNTED } from "../constants.js";

/**
 * The count of the records answering the applied query, as exactly as the
 * source counted them: null while a request is pending; unknown where the
 * result failed, counts nothing, or answers another query, as one kept
 * beside a failure or a withheld query does. The one reading of the count
 * the bar both shows and says. Pure.
 *
 * @param answer - The provider's answer state.
 * @returns The count, or null while pending.
 */
export default function readAnswerCount(
  answer: AnswerState<object>,
): Count | null {
  if (answer.pendingRequestId !== null) return null;
  if (!answer.resultMatchesQuery || answer.result.status !== "ready") {
    return UNCOUNTED;
  }
  return answer.result.counts?.matched ?? UNCOUNTED;
}
