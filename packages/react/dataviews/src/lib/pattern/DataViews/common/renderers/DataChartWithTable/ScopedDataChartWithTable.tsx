import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ReactElement } from "react";
import { Announcer } from "../../../../../common/index.js";
import { RendererSwitch } from "../../../../../common/RendererSwitch/index.js";
import { useAnnouncer } from "../../../../../hooks/index.js";
import { ScopedDataChart } from "../DataChart/index.js";
import { ScopedDataTable } from "../DataTable/index.js";
import type { ScopedDataChartWithTableProps } from "./types.js";

const componentCssClassName = "ds data-chart-with-table";

/**
 * The chart and its table within their UI scope, with their words and names
 * supplied resolved, so the chart, the table and the switch speak one set
 * of words and give the data one set of names. Never exported from the
 * package.
 */
export default function ScopedDataChartWithTable<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  provider,
  chartProps,
  tableProps,
  label,
  messages,
  names,
  className,
  ...rest
}: ScopedDataChartWithTableProps<TFields, TRow>): ReactElement {
  // The table speaks through a region of its own, as a standalone table does.
  const { ref, announce } = useAnnouncer();
  return (
    <RendererSwitch
      {...rest}
      label={label ?? messages.renderer}
      messages={messages}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      renderers={[
        {
          id: "chart",
          label: messages.chartRenderer,
          content: (
            <ScopedDataChart
              {...chartProps}
              provider={provider}
              messages={messages}
              names={names}
            />
          ),
        },
        {
          id: "table",
          label: messages.tableRenderer,
          content: (
            <ScopedDataTable
              {...tableProps}
              provider={provider}
              messages={messages}
              names={names}
              announce={announce}
              announcer={<Announcer ref={ref} />}
            />
          ),
        },
      ]}
    />
  );
}
