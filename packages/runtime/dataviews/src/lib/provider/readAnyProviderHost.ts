import type { SchemaFieldDefinition } from "../schema/index.js";
import type { DataViewsStore } from "../store/index.js";
import readProviderRegistry from "./readProviderRegistry.js";
import readStoreRegistry from "./readStoreRegistry.js";
import type { AnyDataViewsProvider, ProviderHost } from "./types.js";

/**
 * The host of a provider over any collection: less what only the provider's
 * own types can say of a record. Applicability stays, since it reads a row's
 * type name and nothing else of it.
 */
type AnyProviderHost = Omit<
  ProviderHost<readonly SchemaFieldDefinition[], object>,
  "collection" | "complete"
> &
  Pick<AnyDataViewsProvider, "collection">;

/**
 * The internal host of a provider held over any collection, or of its
 * store, as a machine reads it: less what only the provider's own types can
 * say of a record. Throws for anything this package's provider factory did
 * not build.
 */
export default function readAnyProviderHost(
  owner: AnyDataViewsProvider | DataViewsStore<object>,
): AnyProviderHost {
  const host =
    readProviderRegistry().get(owner) ?? readStoreRegistry().get(owner);
  if (host === undefined) {
    throw new Error(
      "a machine requires a provider created by createDataViewsProvider, or its store",
    );
  }
  // Every host registered answers as one over any collection does: what is
  // left out here is all that asks for the provider's own record.
  return host as AnyProviderHost;
}
