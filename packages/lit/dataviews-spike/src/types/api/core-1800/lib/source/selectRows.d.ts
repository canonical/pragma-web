import { type Slice } from "../query/index.js";
import type { ExecuteSliceConfig } from "./types.js";
/**
 * The rows a query's filter and search select, in the order given. The
 * predicates over `lifted` are left out, as a facet over that field is
 * computed — null lifts none. A row of a type a field does not apply to
 * satisfies none of that field's predicates, `isSet` with `false` included,
 * though it holds no value there.
 */
export default function selectRows<TRow extends object>(rows: readonly TRow[], slice: Slice, config: Pick<ExecuteSliceConfig, "schema" | "searchFields"> & Partial<Pick<ExecuteSliceConfig, "types">>, lifted: string | null): readonly TRow[];
