import type { QueryState } from "../store/index.js";
import placeConjuncts from "./placeConjuncts.js";
import type { PlacedConjunct } from "./types.js";

/**
 * The conjuncts the query state holds on one field, each with its place,
 * in canonical order: one quick filter's slice of the query. Pure.
 *
 * @param state - The query state.
 * @param field - The field.
 * @returns The field's conjuncts.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function listFieldConjuncts(
  state: QueryState,
  field: string,
): readonly PlacedConjunct[] {
  return placeConjuncts(state.slice).filter(
    ({ predicate }) => predicate.field === field,
  );
}
