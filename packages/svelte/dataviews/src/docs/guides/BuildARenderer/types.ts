/** What the lists of the guide share. */

import type {
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";

/**
 * What the list reads and commands: the members a provider and the scope of
 * `getDataViews` both carry. The collection carries the field names a sort
 * term may name.
 */
export type RecordListScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Pick<
  DataViewsProvider<TFields, TRow>,
  "collection" | "store" | "capabilities"
>;

/** What the standalone list and its connected twin both take. */
export type RecordListProps<TRow extends object = RowRecord> = {
  /** The list's accessible name. */
  label: string;
  /** The text one record is listed as, and its checkbox named by. */
  nameRecord: (record: TRow) => string;
  /** Draws a checkbox on each record, over the provider's selection. */
  selectable?: boolean | undefined;
  /**
   * The field the list offers to sort by, and the name of its sort controls.
   * Left out, or naming a field the source cannot sort by, it offers no sort.
   */
  sortBy?: { readonly field: string; readonly label: string } | undefined;
  /** The words the list says, over English. */
  messages?: Partial<DataViewsMessages> | undefined;
  /** The names of the collection's data, over the collection's own. */
  labels?: DataViewsLabels | undefined;
};
