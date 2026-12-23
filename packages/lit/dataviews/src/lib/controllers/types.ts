import type {
  DataViewsProvider,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { FilterHandles } from "@canonical/dataviews-core/bindings";

/** What an element inside a root reads and commands, typed by its collection. */
export type DataViewsScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Pick<
  DataViewsProvider<TFields, TRow>,
  "collection" | "capabilities" | "store" | "views" | "refresh" | "runAction"
> & {
  /** This root's own filter handles, one per field and legal operator. */
  readonly filters: FilterHandles<TFields>;
};
