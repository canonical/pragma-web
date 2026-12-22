import type { Slice } from "../query/index.js";
import type { Facet } from "../result/index.js";
import { type SchemaFieldDefinition } from "../schema/index.js";
import type { ExecuteSliceConfig } from "./types.js";
/**
 * Compute the facets of the given fields over complete local input: each
 * over the rows the query's filter and search select with that field's own
 * predicates lifted, so a restriction on a field never hides the other
 * values of that field or narrows its own range. Each field must be one the
 * schema defines with a kind that has a facet.
 *
 * `selected` is what the query selects with nothing lifted: a field the query
 * does not restrict has nothing to lift, so its facet reads those rows rather
 * than selecting them again, and only a restricted field costs a pass.
 */
export default function readFacets(rows: readonly object[], slice: Slice, definitions: readonly SchemaFieldDefinition[], config: Pick<ExecuteSliceConfig, "schema" | "searchFields"> & Partial<Pick<ExecuteSliceConfig, "types">>, selected: readonly object[]): Readonly<Record<string, Facet>>;
