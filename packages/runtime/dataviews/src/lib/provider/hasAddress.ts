import type { SchemaFieldDefinition } from "../schema/index.js";
import readProviderHost from "./readProviderHost.js";
import type { DataViewsProvider } from "./types.js";

/** Whether the provider's state has an address, so that a link can lead to it. */
export default function hasAddress<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(provider: DataViewsProvider<TFields, TRow>): boolean {
  return readProviderHost(provider).navigation.spellHref !== undefined;
}
