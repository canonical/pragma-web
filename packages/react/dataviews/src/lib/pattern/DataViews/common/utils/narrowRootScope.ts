import type {
  Collection,
  DataViewsProvider,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  type FilterHandles,
  narrowProvider,
} from "@canonical/dataviews-core/bindings";
import type { ContextOptions } from "../../types.js";

/**
 * Narrow a root's provider and filters to `collection`'s types.
 *
 * @throws When the root's provider was built over another collection.
 */
export default function narrowRootScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  root: Pick<ContextOptions, "provider" | "inputs">,
  collection: Collection<TFields, TRow>,
): {
  readonly provider: DataViewsProvider<TFields, TRow>;
  readonly filters: FilterHandles<TFields>;
} {
  return {
    provider: narrowProvider(root.provider, collection, "useDataViews"),
    // The handles are keyed by the fields of the collection just checked.
    filters: root.inputs.handles as FilterHandles<TFields>,
  };
}
