<script lang="ts">
  import { RendererSwitch } from "../../src/lib/common/RendererSwitch/index.js";
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import { DataViewsCards } from "../../src/lib/pattern/DataViewsCards/index.js";
  import { DataViewsChart } from "../../src/lib/pattern/DataViewsChart/index.js";
  import { DataViewsChartWithTable } from "../../src/lib/pattern/DataViewsChartWithTable/index.js";
  import { DataViewsTable } from "../../src/lib/pattern/DataViewsTable/index.js";
  import { columns, shoutedStatus } from "./cells.fixtures.svelte";
  import type { FixtureProvider } from "./types.js";

  const {
    provider,
    offered = "both",
    title = "name",
    counted = "status",
    measured = "cores",
  }: {
    provider: FixtureProvider;
    /** What the first switch offers: its two renderers, none, or one twice. */
    offered?: "both" | "none" | "twice" | undefined;
    /** The column that heads each of the cards over the provider itself. */
    title?: string | undefined;
    /** The field the bar chart counts. */
    counted?: string | undefined;
    /** The field the range chart measures. */
    measured?: string | undefined;
  } = $props();
</script>

{#snippet table()}<DataViewsTable {columns} label="Machines" selectable />{/snippet}

{#snippet cards()}<DataViewsCards {columns} title="name" label="Machines" selectable><columns.Content column="status" cell={shoutedStatus} /></DataViewsCards>{/snippet}

<DataViews {provider}>
  <RendererSwitch label="Show machines as" renderers={offered === "none" ? [] : [{ id: "table", label: "Table", content: table }, { id: offered === "twice" ? "table" : "cards", label: "Cards", content: cards }]} />
</DataViews>
<DataViewsCards {provider} {columns} {title} label="Machine cards" selectable />
<DataViewsChart {provider} type="bar" field={counted} label="Machines by status" />
<DataViewsChart {provider} type="range" field={measured} />
<DataViewsChartWithTable {provider} chartProps={{ type: "bar", field: "status", label: "Status counts" }} tableProps={{ columns, label: "Counted machines" }} />

<!-- @component
A page of the prototype renderers, all over one provider: a table and cards
behind a switch inside a root, then cards, a bar chart, a range chart and a
chart with its table, each over the provider itself.
-->
