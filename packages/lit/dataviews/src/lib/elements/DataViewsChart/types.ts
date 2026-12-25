import type { DisplayStatus } from "@canonical/dataviews-core";
import type { ProvidedProps, Renderable } from "../../types.js";

/**
 * What a chart draws: "bar", each value a field holds, as a bar as long as
 * its count; "range", the lowest and highest values of a number field, as a
 * band on an axis.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type DataViewsChartType = "bar" | "range";

/**
 * Properties of the chart, inside a root or over a provider of its own.
 *
 * No template checks a property, so the chart checks when it draws, and
 * throws: as a range over a field that is no number; over a field the source
 * does not facet; and as bars over a range, or as a range over values.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type DataViewsChartProps = ProvidedProps & {
  /**
   * What the chart draws, and so what it needs of the field. "bar" needs a
   * field the source facets as values, a choices or a presence field; "range"
   * needs a number field the source facets as a range, and its axis reaches the
   * bounds the schema declares. Undefined until the page says which: the chart
   * waits, so that no field is drawn as bars by accident. Attribute `type`.
   */
  type: DataViewsChartType | undefined;
  /**
   * The field the chart draws, one the provider asks the source to facet.
   * Attribute `field`.
   */
  field: string;
  /**
   * The chart's caption, and the stem of its drawing's name; the field's label
   * when left out. Attribute `label`.
   */
  label?: string | undefined;
  /** What the chart's status says, in place of its message. Property only. */
  renderStatus?: ((status: DisplayStatus) => Renderable) | undefined;
};
