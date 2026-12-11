import type { ReactElement } from "react";
import { useDataViewsRoot } from "../../../hooks/index.js";
import ScopedDataChart from "./ScopedDataChart.js";
import type { DataViewsDataChartProps } from "./types.js";

/**
 * The chart, bound to the enclosing root's provider: it draws exactly what
 * the standalone `DataChart` draws for that provider, of either type,
 * reading the root it is placed in and throwing outside one, and taking the
 * root's words rather than resolving its own. So a chart beside the root's
 * filters redraws as they narrow the query.
 *
 * Not exported from the package root, nor placed on `DataViews`: a
 * work-in-progress prototype, imported from its own module.
 *
 * @implements ds:apps.pattern.data_chart
 *
 * @experimental Pre-release: a work-in-progress prototype, not admitted to
 * the package root; its shape may change or it may be withdrawn.
 */
export default function ConnectedDataChart(
  props: DataViewsDataChartProps,
): ReactElement {
  const { provider, messages, names } = useDataViewsRoot("DataViews.DataChart");
  return (
    <ScopedDataChart
      {...props}
      provider={provider}
      messages={messages}
      names={names}
    />
  );
}

ConnectedDataChart.displayName = "DataViews.DataChart";
