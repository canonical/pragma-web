import { type Slice } from "../query/index.js";
import type { ExecuteSliceConfig } from "./types.js";
/**
 * Execute a query over complete local input: filter, then search, then
 * order. Windowing stays a separate projection (`applyWindow`), so the
 * caller still holds every matching row and can count it.
 *
 * The ordering applied is the effective one: the query's own terms, or the
 * source's declared default when it states none, then the source's
 * tiebreak. An empty `slice.sort` is therefore the documented default, never
 * "unordered". Nothing here groups: no source declares a groupable field,
 * and a grouped request is refused before it reaches this.
 */
export default function executeSlice<TRow extends object>(rows: readonly TRow[], slice: Slice, config: ExecuteSliceConfig): readonly TRow[];
