import type {
  AnswerState,
  Facet,
  QueryState,
  Slice,
} from "@canonical/dataviews-core";
import { useMemo } from "react";
import { useDataViewsValue } from "../../../../../../../../hooks/index.js";
import { isSameFacet } from "../../../../../../../../utils/index.js";
import type { UseFieldFacetsProps, UseFieldFacetsResult } from "./types.js";

/** Whether facets are still on their way: none listed, and some asked for. */
const readPending = ({ result }: AnswerState<object>): boolean =>
  result.facets === null &&
  (result.status === "pending" || result.status === "refreshing");

/**
 * One field's facets, and nothing else of the state: the one answering the
 * applied query, for counts, the latest, for the server's options, and
 * whether any are still on their way. A result or a query move that leaves
 * the field's facets as they were renders nothing.
 *
 * @returns The field's facets.
 */
export default function useFieldFacets(
  ...[provider, field]: UseFieldFacetsProps
): UseFieldFacetsResult {
  const { query, answer } = provider.store;
  const readLatest = useMemo(
    () =>
      (state: AnswerState<object>): Facet | null =>
        state.result.facets?.[field] ?? null,
    [field],
  );
  const latest = useDataViewsValue(answer.state, {
    select: readLatest,
    isEqual: isSameFacet,
  });
  // The slice the latest result answered, read only while it lists the
  // field's facet, so a field without one renders for no slice moving.
  const readAnsweredSlice = useMemo(
    () =>
      (state: AnswerState<object>): Slice | undefined =>
        state.result.facets?.[field] === undefined
          ? undefined
          : state.result.provenance?.slice,
    [field],
  );
  const answeredSlice = useDataViewsValue(answer.state, {
    select: readAnsweredSlice,
  });
  const pending = useDataViewsValue(answer.state, { select: readPending });
  // The latest facet while it answers the applied slice: read off the query
  // as that facet or null, so a query move that leaves it so renders nothing.
  const readAnswered = useMemo(
    () =>
      (state: QueryState): Facet | null =>
        state.slice === answeredSlice ? latest : null,
    [answeredSlice, latest],
  );
  const answered = useDataViewsValue(query.state, { select: readAnswered });
  return useMemo(
    () => ({ answered, latest, pending }),
    [answered, latest, pending],
  );
}
