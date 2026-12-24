import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { DataViewsStore } from "../store/index.js";
import readProviderRegistry from "./readProviderRegistry.js";
import readStoreRegistry from "./readStoreRegistry.js";
import type {
  AnyDataViewsProvider,
  AnyProviderHost,
  DataViewsProvider,
  ProviderHost,
} from "./types.js";

/**
 * The internal host of a provider, or of its store, for the core and for
 * tests. A provider held over any collection answers with the host less what
 * only its own types can say of a record. Throws for anything this package's provider factory did
 * not build.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readProviderHost<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  owner: DataViewsProvider<TFields, TRow> | DataViewsStore<TRow>,
): ProviderHost<TFields, TRow>;
export default function readProviderHost(
  owner: AnyDataViewsProvider | DataViewsStore<object>,
): AnyProviderHost;
export default function readProviderHost(owner: object): unknown {
  const host =
    readProviderRegistry().get(owner) ?? readStoreRegistry().get(owner);
  if (host === undefined) {
    throw new Error(
      "readProviderHost requires a provider created by createDataViewsProvider, or its store",
    );
  }
  // Registered with the provider's own type, and read back at it.
  return host;
}
