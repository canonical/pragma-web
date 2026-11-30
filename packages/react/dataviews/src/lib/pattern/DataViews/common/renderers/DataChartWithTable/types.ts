import type {
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ResolvedLabels } from "@canonical/dataviews-core/bindings";
import type { ComponentProps } from "react";
import type { ConnectedColumns } from "../../../types.js";
import type { DataChartProps } from "../DataChart/index.js";
import type { DataTableColumn, DataTableProps } from "../DataTable/index.js";

type OwnProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> = {
  /** The provider the chart and the table both read: one query, one result, one selection. */
  readonly provider: DataViewsProvider<TFields, TRow>;
  /** The chart's own props, less the provider and the words, which it takes from here. */
  readonly chartProps: Omit<
    DataChartProps<TFields, TRow>,
    "provider" | "messages" | "labels"
  >;
  /** The table's own props, less the provider and the words, which it takes from here. */
  readonly tableProps: Omit<
    DataTableProps<TFields, TRow>,
    "provider" | "messages" | "labels"
  >;
  /** The switch's accessible name, naming its choice too. Defaults to the messages' `renderer`. */
  readonly label?: string;
  /** The words the chart, the table and the switch render, over English. */
  readonly messages?: Partial<DataViewsMessages>;
  /** The names of the collection's data, in the reader's language. */
  readonly labels?: DataViewsLabels<TFields>;
};

/**
 * DataChartWithTable props. The root is the renderer switch's `section`,
 * named by `label`, so it extends native section props, less `children`,
 * since what it holds is the chart and the table, and `aria-label` and
 * `aria-labelledby`, which `label` sets.
 *
 * @experimental Pre-release: a work-in-progress prototype, not admitted to
 * the package root; its shape may change or it may be withdrawn.
 */
export type DataChartWithTableProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = OwnProps<TFields, TRow> &
  Omit<
    ComponentProps<"section">,
    | keyof OwnProps<TFields, TRow>
    | "children"
    | "aria-label"
    | "aria-labelledby"
  >;

/**
 * Props of the chart and table within their UI scope: the part's own, with
 * its words and names resolved. Never exported from the package.
 */
export type ScopedDataChartWithTableProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Omit<DataChartWithTableProps<TFields, TRow>, "messages" | "labels"> & {
  /** Every message the chart, the table and the switch render, resolved. */
  readonly messages: DataViewsMessages;
  /** The names they give the data, resolved. */
  readonly names: ResolvedLabels;
};

type Standalone<TRow extends object> = DataChartWithTableProps<
  readonly SchemaFieldDefinition[],
  NoInfer<TRow>
>;

/**
 * Props of the connected chart with its table: the standalone's own, less
 * the provider and the words, which come from the enclosing root. The
 * table's columns from `createColumns` type `TRow`; plain columns read
 * `RowRecord`.
 *
 * @experimental Pre-release: a work-in-progress prototype, not admitted to
 * the package root; its shape may change or it may be withdrawn.
 */
export type DataViewsDataChartWithTableProps<TRow extends object = RowRecord> =
  Omit<Standalone<TRow>, "provider" | "messages" | "labels" | "tableProps"> & {
    /** The table's own props, less the provider and the words. */
    readonly tableProps: Omit<Standalone<TRow>["tableProps"], "columns"> & {
      /** The table's columns, in declared order. */
      readonly columns: ConnectedColumns<TRow, DataTableColumn<NoInfer<TRow>>>;
    };
  };
