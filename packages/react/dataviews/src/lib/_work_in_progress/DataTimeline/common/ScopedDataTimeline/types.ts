import type {
  DataViewsMessages,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ResolvedLabels } from "@canonical/dataviews-core/bindings";
import type { DataTimelineProps } from "../../types.js";

/**
 * Props of the scoped timeline: the timeline's own, with the words and the
 * names resolved.
 *
 * @experimental Pre-release: a work-in-progress spike, not admitted to the
 * package root; its shape may change or it may be withdrawn.
 */
export type ScopedDataTimelineProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Omit<DataTimelineProps<TFields, TRow>, "messages" | "labels"> & {
  /** Every message the timeline renders, resolved. */
  readonly messages: DataViewsMessages;
  /** The names of the collection's data, resolved. */
  readonly names: ResolvedLabels;
};
