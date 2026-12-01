import type { AnswerState, QueryState, Slice } from "@canonical/dataviews-core";
import { useMemo } from "react";
import { useDataViewsValue } from "../../../../../../hooks/index.js";
import type {
  UseSuggestedFacetsProps,
  UseSuggestedFacetsResult,
} from "./types.js";

/** The facets of a result, by field. */
type Facets = AnswerState<object>["result"]["facets"];

/** No facets: what is read while no value is suggested. */
const NO_FACETS: UseSuggestedFacetsResult = Object.freeze({
  answered: null,
  latest: null,
});

/** Nothing: what each read selects while no field's values are suggested. */
const readNothing = (): null => null;

/** The latest result's facets. */
const readFacets = (answer: AnswerState<object>): Facets =>
  answer.result.facets;

/** The slice the latest result answered. */
const readAnsweredSlice = (answer: AnswerState<object>): Slice | null =>
  answer.result.provenance?.slice ?? null;

/**
 * The facets a field's values are suggested from — those answering the
 * applied query, for counts, and the latest, for the server's options —
 * read only while a field's values are suggested, so a result landing
 * re-renders the bar only then.
 *
 * @returns The facets, or none.
 */
export default function useSuggestedFacets(
  ...[provider, field]: UseSuggestedFacetsProps
): UseSuggestedFacetsResult {
  const { query, answer } = provider.store;
  const reading = field !== null;
  const latest = useDataViewsValue(answer.state, {
    select: reading ? readFacets : readNothing,
  });
  const answeredSlice = useDataViewsValue(answer.state, {
    select: reading ? readAnsweredSlice : readNothing,
  });
  // The latest facets while they answer the applied slice, else null.
  const readAnswered = useMemo(
    () =>
      (state: QueryState): Facets =>
        state.slice === answeredSlice ? latest : null,
    [answeredSlice, latest],
  );
  const answered = useDataViewsValue(query.state, { select: readAnswered });
  return useMemo(
    () => (reading ? { answered, latest } : NO_FACETS),
    [reading, answered, latest],
  );
}
