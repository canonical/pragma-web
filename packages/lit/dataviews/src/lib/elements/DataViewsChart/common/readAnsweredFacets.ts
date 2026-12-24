import type {
  Facet,
  QueryState,
  ResultGroupState,
  Slice,
} from "@canonical/dataviews-core";

/** A slice's filter and search, spelled to compare by value. */
const spellRestriction = ({ filter, search }: Slice): string =>
  JSON.stringify([filter, search]);

/**
 * Read the facets that answer the applied filter and search, and nothing
 * else of the state: a chart never shows counts or ranges computed for
 * another restriction, and a new ordering keeps them.
 *
 * @param query - The query in force.
 * @param result - The latest result.
 * @returns The facets by field; null while no result answers the query's
 * filter and search.
 *
 * @experimental Private to the prototype chart, and may change with it.
 */
export default function readAnsweredFacets(
  query: QueryState,
  result: ResultGroupState<object>,
): Readonly<Record<string, Facet | undefined>> | null {
  const answered = result.outcome.provenance?.slice;
  return answered !== undefined &&
    (answered === query.slice ||
      spellRestriction(answered) === spellRestriction(query.slice))
    ? result.outcome.facets
    : null;
}
