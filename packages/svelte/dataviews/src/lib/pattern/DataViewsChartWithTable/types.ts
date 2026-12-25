import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { NativeProps, ProviderProps } from "../../types.js";
import type { DataViewsChartProps } from "../DataViewsChart/index.js";
import type { DataViewsTableProps } from "../DataViewsTable/index.js";

/** What the chart and the table take from here, and so not from their own props. */
type Shared = "provider" | "messages" | "labels";

/** A part's own props, each of its shapes less what is shared. */
type Own<TProps> = TProps extends unknown ? Omit<TProps, Shared> : never;

type OwnProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TValues extends object,
> = {
  /**
   * The chart's own props, less the provider and the words, which it takes
   * from here.
   */
  chartProps: Own<DataViewsChartProps<TFields, TRow>>;
  /**
   * The table's own props, less the provider and the words, which it takes
   * from here. What its columns draw goes in its `children`, as a snippet of
   * the list's own `<columns.Content>` parts.
   */
  tableProps: Own<DataViewsTableProps<TFields, TRow, TValues>>;
  /**
   * The switch's accessible name, which names its choice too; the messages'
   * `renderer` by default.
   */
  label?: string | undefined;
};

/**
 * What the switch inside is handed: the part's own props, and every
 * attribute of its `section`. Private to the part.
 */
export type SwitchedProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TValues extends object,
> = OwnProps<TFields, TRow, TValues> &
  NativeProps<
    "section",
    keyof OwnProps<TFields, TRow, TValues> | "aria-label" | "aria-labelledby"
  >;

/**
 * Props of the chart with its table, inside a root or over a provider of
 * their own. Every other attribute goes to the switch's `section`, which
 * `label` names.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type DataViewsChartWithTableProps<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
  TValues extends object = object,
> = SwitchedProps<TFields, TRow, TValues> & ProviderProps<TFields, TRow>;
