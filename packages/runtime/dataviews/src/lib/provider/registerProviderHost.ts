import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import readProviderRegistry from "./readProviderRegistry.js";
import readStoreRegistry from "./readStoreRegistry.js";
import type { DataViewsProvider, ProviderHost } from "./types.js";

/**
 * Pair a provider, and its store, with its host. Called once, by the
 * provider's factory: neither carries a member pointing at the host, and
 * the only way from one to the other is the registry.
 *
 * @note Impure by design: writes the provider domain's registry.
 */
export default function registerProviderHost<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  provider: DataViewsProvider<TFields, TRow>,
  host: ProviderHost<TFields, TRow>,
): void {
  readProviderRegistry().set(provider, host);
  readStoreRegistry().set(provider.store, host);
}
