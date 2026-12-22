import { type RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { DataViewsProvider, DataViewsProviderConfig } from "./types.js";
/**
 * Create the provider that owns a collection's state in one store;
 * construction starts nothing, and `observe()` starts its ports.
 *
 * @note Impure by design: observing subscribes to the navigation adapter,
 * the persistor and the source's client.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createDataViewsProvider<TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord>(config: DataViewsProviderConfig<TFields, TRow>): DataViewsProvider<TFields, TRow>;
