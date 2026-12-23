import type { Count, ResultGroupState } from "@canonical/dataviews-core";
import { readAnswerCount } from "@canonical/dataviews-core/bindings";
import { useDataViewsValue } from "../../../../../../hooks/index.js";
import { UNCOUNTED } from "../constants.js";
import type { UseAnswerCountProps, UseAnswerCountResult } from "./types.js";

/** The count answering the applied query; unknown while pending. */
const readLiveCount = (result: ResultGroupState<object>): Count =>
  readAnswerCount(result) ?? UNCOUNTED;

/** Two counts that say the same. */
const isSameCount = (a: Count, b: Count): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * The live count of the records the applied query matches, with how
 * exactly the source counted them, read narrowly so a result that counts
 * the same renders nothing.
 *
 * @returns The count; unknown while none answers the applied query.
 * @note Impure: subscribes to the store's result while mounted.
 */
export default function useAnswerCount(
  ...[provider]: UseAnswerCountProps
): UseAnswerCountResult {
  return useDataViewsValue(provider.store.result.state, {
    select: readLiveCount,
    isEqual: isSameCount,
  });
}
