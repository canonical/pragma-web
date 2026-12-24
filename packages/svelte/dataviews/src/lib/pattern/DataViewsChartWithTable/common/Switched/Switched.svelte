<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object, TValues extends object"
>
  import type { SchemaFieldDefinition } from "@canonical/dataviews-core";
  import { RendererSwitch } from "../../../../common/RendererSwitch/index.js";
  import getRoot from "../../../../scope/getRoot.js";
  import { DataViewsChart } from "../../../DataViewsChart/index.js";
  import { DataViewsTable } from "../../../DataViewsTable/index.js";
  import type { SwitchedProps } from "../../types.js";

  const {
    chartProps,
    tableProps,
    label,
    class: className,
    ...rest
  }: SwitchedProps<TFields, TRow, TValues> = $props();

  const root = getRoot("DataViewsChartWithTable");
</script>

{#snippet chart()}<DataViewsChart {...chartProps} />{/snippet}

{#snippet table()}<DataViewsTable {...tableProps} />{/snippet}

<RendererSwitch {...rest} {label} class={["ds data-chart-with-table", className]} renderers={[{ id: "chart", label: root.messages.chartRenderer, content: chart }, { id: "table", label: root.messages.tableRenderer, content: table }]} />

<!-- @component
The chart and its table behind one switch, both reading the root around
them: one provider, one set of words and one live region.

@experimental Private to the prototype chart with its table, and may change
with it.
-->
