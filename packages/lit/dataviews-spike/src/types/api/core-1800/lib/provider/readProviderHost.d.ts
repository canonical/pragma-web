import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { DataViewsStore } from "../store/index.js";
import type { DataViewsProvider, ProviderHost } from "./types.js";
/**
 * The internal host of a provider, or of its store, for a framework
 * binding. Throws for anything this package's provider factory did not
 * build.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readProviderHost<TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord>(owner: DataViewsProvider<TFields, TRow> | DataViewsStore<TRow>): ProviderHost<TFields, TRow>;
