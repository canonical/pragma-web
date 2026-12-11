import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
import type { ReactElement } from "react";
import { useLabels, useMessages } from "../../../../../hooks/index.js";
import ScopedDataChart from "./ScopedDataChart.js";
import type { DataChartProps } from "./types.js";

/**
 * A prototype chart of one field's facet: its values as bars, or its range
 * as a band, with the numbers in a table. Its status is its own facet's.
 *
 * @implements ds:apps.pattern.data_chart
 *
 * @note Impure: observes the provider while mounted.
 *
 * @experimental Pre-release: a work-in-progress prototype, not admitted to
 * the package root; its shape may change or it may be withdrawn.
 */
export default function DataChart<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({ messages, labels, ...props }: DataChartProps<TFields, TRow>): ReactElement {
  if (!isDataViewsProvider(props.provider)) {
    throw new Error(
      "DataChart requires a provider created by createDataViewsProvider",
    );
  }
  const words = useMessages({ messages });
  const names = useLabels(props.provider.collection, { labels });
  return <ScopedDataChart {...props} messages={words} names={names} />;
}
