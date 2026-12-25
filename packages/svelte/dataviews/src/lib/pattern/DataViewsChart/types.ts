import type {
  DisplayStatus,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Snippet } from "svelte";
import type { NativeProps, ProviderProps } from "../../types.js";

/**
 * What a chart draws: "bar", each value a field holds, as a bar as long as
 * its count; "range", the lowest and highest values of a number field, as a
 * band on an axis.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type DataViewsChartType = "bar" | "range";

type OwnProps = {
  /**
   * What the chart draws, and so what it needs of the field. "bar" needs a
   * field the source facets as values, a `choices` or presence field; "range"
   * needs a number field the source facets as a range, and its axis reaches
   * the bounds the schema declares. Required, so that no field is drawn as
   * bars by accident.
   */
  type: DataViewsChartType;
  /** The field the chart draws, one the provider asks the source to facet. */
  field: string;
  /**
   * The chart's caption, and the stem of its drawing's accessible name; the
   * field's label by default.
   */
  label?: string | undefined;
  /** What the chart's status says, in place of its message. */
  status?: Snippet<[DisplayStatus]> | undefined;
};

/**
 * Props of the chart, inside a root or over a provider of its own. Every
 * other attribute goes to its `figure`, which its caption names.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type DataViewsChartProps<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = OwnProps &
  ProviderProps<TFields, TRow> &
  NativeProps<
    "figure",
    keyof OwnProps | "aria-label" | "aria-labelledby" | "aria-busy"
  >;
