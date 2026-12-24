import type {
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ContextOptions } from "../../types.js";

/**
 * Type a root's provider by the records its part draws: `RowRecord` for a
 * plain list of fields, or the records the part's columns were declared
 * over. A table then checks those columns against this provider's collection
 * before it draws a row; cards and charts take theirs as given.
 */
export default function narrowRootRecords<TRow extends object>(
  provider: ContextOptions["provider"],
): DataViewsProvider<readonly SchemaFieldDefinition[], TRow> {
  // `TRow` is the brand of the part's columns, which is this package's own
  // type: the core, which knows no brand, cannot narrow by it.
  return provider as unknown as DataViewsProvider<
    readonly SchemaFieldDefinition[],
    TRow
  >;
}
