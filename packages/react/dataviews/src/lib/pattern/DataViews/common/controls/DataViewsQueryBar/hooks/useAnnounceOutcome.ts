import { createOutcome } from "@canonical/dataviews-core/bindings";
import { useEffect, useMemo } from "react";
import type {
  UseAnnounceOutcomeProps,
  UseAnnounceOutcomeResult,
} from "./types.js";

/**
 * Say a commit's outcome through the announcer once its result lands,
 * worded with the result's count: at once when nothing is pending. A later
 * outcome replaces one still waiting, the bar's own included, so only the
 * last is said.
 *
 * @returns The function that says an outcome.
 * @note Impure: subscribes to the store's result while mounted.
 */
export default function useAnnounceOutcome(
  ...[provider, announce]: UseAnnounceOutcomeProps
): UseAnnounceOutcomeResult {
  const { state } = provider.store.result;
  const outcome = useMemo(
    () => createOutcome(state, announce),
    [state, announce],
  );
  useEffect(() => {
    const stop = state.subscribe(outcome.settle);
    return () => {
      stop();
      outcome.drop();
    };
  }, [state, outcome]);
  return outcome.say;
}
