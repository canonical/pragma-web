import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import readProviderHost from "./readProviderHost.js";
import type { DataViewsProvider } from "./types.js";

/**
 * Whether a provider's links and GET forms lead somewhere without scripts:
 * only a navigation adapter with `spellHref` spells an address.
 *
 * @param provider - The provider.
 * @returns Whether it does.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function hasDestinations<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(provider: DataViewsProvider<TFields, TRow>): boolean {
  return readProviderHost(provider).navigation.spellHref !== undefined;
}
