<script lang="ts" module>
  import {
    machineCollection,
    readHostName,
  } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../lib/columns/index.js";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import {
    DataViewsChart,
    type DataViewsChartType,
  } from "../../lib/pattern/DataViewsChart/index.js";
  import { DataViewsFilters } from "../../lib/pattern/DataViewsFilters/index.js";
  import { DataViewsPagination } from "../../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsTable } from "../../lib/pattern/DataViewsTable/index.js";
  import createStoryProvider from "../createStoryProvider.js";
  import type { MachineProviderConfig, StoryNames } from "../types.js";

  /** The table beside the chart. */
  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
      { field: "cores", header: "Cores" },
    ],
  });
</script>

<script lang="ts">
  const {
    type,
    field,
    label,
    beside,
    options,
    messages,
    labels,
  }: StoryNames & {
    type: DataViewsChartType;
    /** The field the chart draws. */
    field: string;
    /** The chart's caption. */
    label?: string | undefined;
    /**
     * Draws the chart inside a root: with nothing beside it, or after the
     * filters, and before a table and its pagination where the story asks
     * for them too.
     */
    beside?: "nothing" | "filters" | "filters and table" | undefined;
    /** How the story sets its provider up. */
    options?: MachineProviderConfig | undefined;
  } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider({
    facets: ["status", "cores"],
    ...options,
  });
</script>

{#if beside === undefined}<DataViewsChart {provider} {type} {field} {label} {messages} {labels} />{:else}<DataViews {provider} {messages} {labels}>{#if beside !== "nothing"}<DataViewsFilters />{/if}<DataViewsChart {type} {field} {label} />{#if beside === "filters and table"}<DataViewsTable {columns} label="Machines" getRowLabel={readHostName} /><DataViewsPagination sizes={[5, 10]} />{/if}</DataViews>{/if}

<!-- @component
The chart over a provider that asks its source for the statuses' counts and
the cores' range: on its own, in the story's words, or inside a root, alone
or beside the filters.
-->
