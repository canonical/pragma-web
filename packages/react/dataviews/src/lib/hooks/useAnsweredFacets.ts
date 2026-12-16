import type {
  AnswerState,
  QueryState,
  RowRecord,
  SchemaFieldDefinition,
  Slice,
} from "@canonical/dataviews-core";
import type {
  UseAnsweredFacetsProps,
  UseAnsweredFacetsResult,
} from "./types.js";
import useDataViewsValue from "./useDataViewsValue.js";

/** A slice's filter and search, spelled to compare by value. */
const spellRestriction = ({ filter, search }: Slice): string =>
  JSON.stringify([filter, search]);

/** The applied query's slice. One function at module scope, so the read keeps one subscription. */
const readSlice = (query: QueryState): Slice => query.slice;

/** The latest result. One function at module scope, as above. */
const readResult = <TRow extends object>(
  answer: AnswerState<TRow>,
): AnswerState<TRow>["result"] => answer.result;

/**
 * The facets answering the applied filter and search, and nothing else of
 * the state: a chart or a control never shows counts or ranges computed
 * for another restriction, and a re-sort keeps them.
 */
export default function useAnsweredFacets<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  ...[provider]: UseAnsweredFacetsProps<TFields, TRow>
): UseAnsweredFacetsResult {
  const slice = useDataViewsValue(provider.store.query.state, {
    select: readSlice,
  });
  const result = useDataViewsValue(provider.store.answer.state, {
    select: readResult<TRow>,
  });
  // The facets of the result answering the applied filter and search, or
  // null while none does, so a pending sort or grouping keeps them.
  const answered = result.provenance?.slice;
  return answered !== undefined &&
    (answered === slice ||
      spellRestriction(answered) === spellRestriction(slice))
    ? result.facets
    : null;
}
