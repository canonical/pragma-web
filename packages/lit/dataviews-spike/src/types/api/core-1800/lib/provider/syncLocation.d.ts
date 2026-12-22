import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { LocationSync, LocationSyncConfig } from "./types.js";
/**
 * Keep the host's query and a navigation adapter in step: a transition the
 * host announces is written in its history mode, and a move the adapter
 * announces is read, its refused clauses reported, its query adopted and a
 * table's arrangement moved into the preferences.
 *
 * @note Impure by design: observing subscribes to the navigation adapter
 * and the host, and the loop writes the adapter.
 */
export default function syncLocation<TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord>(config: LocationSyncConfig<TFields, TRow>): LocationSync;
