/** Core types this surface names, now the core's own. */
import type { DataViewsStore, RowRecord } from "@canonical/dataviews-core";

export type { FieldValueOf } from "@canonical/dataviews-core/bindings";

export type CleanStore<TRow extends object = RowRecord> = DataViewsStore<TRow>;
