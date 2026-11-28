import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { DataViewsStore } from "../store/index.js";
import readProviderRegistry from "./readProviderRegistry.js";
import type { DataViewsProvider, ProviderHost } from "./types.js";

/**
 * The internal host of a provider, for a framework binding: the record
 * readers, the predicate commands and the request lifecycle a binding
 * drives. Throws for anything that is not a provider this package built;
 * a store is declared for its tests, and throws too.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readProviderHost<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  owner: DataViewsProvider<TFields, TRow> | DataViewsStore<TRow>,
): ProviderHost<TFields, TRow> {
  const host = readProviderRegistry().get(owner);
  if (host === undefined) {
    throw new Error(
      "readProviderHost requires a provider created by createDataViewsProvider",
    );
  }
  // Registered with the provider's own type, and read back at it.
  return host as ProviderHost<TFields, TRow>;
}
