import type { AnswerState, Count } from "@canonical/dataviews-core";
import { useDataViewsValue } from "../../../../../../hooks/index.js";
import { UNCOUNTED } from "../constants.js";
import { readAnswerCount } from "../utils/index.js";
import type { UseAnswerCountProps, UseAnswerCountResult } from "./types.js";

/** The count answering the applied query; unknown while pending. */
const readLiveCount = (answer: AnswerState<object>): Count =>
  readAnswerCount(answer) ?? UNCOUNTED;

/** Two counts that say the same. */
const isSameCount = (a: Count, b: Count): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * The live count of the records the applied query matches, with how
 * exactly the source counted them, read narrowly so a result that counts
 * the same renders nothing.
 *
 * @returns The count; unknown while none answers the applied query.
 * @note Impure: subscribes to the provider's answer state while mounted.
 */
export default function useAnswerCount(
  ...[provider]: UseAnswerCountProps
): UseAnswerCountResult {
  return useDataViewsValue(provider.store.answer.state, {
    select: readLiveCount,
    isEqual: isSameCount,
  });
}
