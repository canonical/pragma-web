import type { Collection } from "../collection/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import isDataViewsProvider from "./isDataViewsProvider.js";
import type { AnyDataViewsProvider, DataViewsProvider } from "./types.js";

/**
 * Narrow a provider held over any collection to the types of `collection`,
 * for whoever holds the collection it was built over: the collection is the
 * witness, compared by identity. What a binding calls where an application
 * asks for its records by their collection, in place of a cast of its own.
 *
 * @param provider - The provider, as a binding holds it.
 * @param collection - The collection the caller says it was built over.
 * @param part - The caller's name, for the message.
 * @returns The same provider, typed over the collection.
 * @throws When the provider is not one `createDataViewsProvider` built, or
 * was built over another collection.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function narrowProvider<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  provider: AnyDataViewsProvider,
  collection: Collection<TFields, TRow>,
  part: string,
): DataViewsProvider<TFields, TRow> {
  if (!isDataViewsProvider(provider)) {
    throw new Error(
      `${part} requires a provider created by createDataViewsProvider`,
    );
  }
  if (provider.collection !== collection) {
    throw new Error(
      `${part} was given a collection other than the one its provider was built over`,
    );
  }
  // Proved just above: the factory built this provider over this very
  // collection, whose types are therefore the provider's own.
  return provider as DataViewsProvider<TFields, TRow>;
}
