import type { ProvidedProps } from "../../types.js";
import type { DataViewsChartProps } from "../DataViewsChart/index.js";
import type { DataViewsTableProps } from "../DataViewsTable/index.js";

/** A part's own properties, less the provider and the words given here. */
type Own<TProps> = Omit<TProps, keyof ProvidedProps>;

/**
 * Properties of the chart with its table, inside a root or over a provider
 * of their own.
 *
 * No template checks a property, so the part checks when it draws: it
 * throws where the chart or the table would.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type DataViewsChartWithTableProps = ProvidedProps & {
  /**
   * The chart's own properties, less the provider and the words, which it takes
   * from here. Undefined until the page has them: the part waits, and leaves a
   * server's markup as it is. Property only.
   */
  chartProps: Own<DataViewsChartProps> | undefined;
  /**
   * The table's own properties, less the provider and the words, which it takes
   * from here, and the `id` its settings are kept under, where it has settings.
   * Undefined until the page has them, as `chartProps`. Property only.
   */
  tableProps:
    | (Own<DataViewsTableProps> & { readonly id?: string | undefined })
    | undefined;
  /**
   * The switch's accessible name, and its choice's; the messages' `renderer`
   * when left out. Attribute `label`.
   */
  label?: string | undefined;
};
