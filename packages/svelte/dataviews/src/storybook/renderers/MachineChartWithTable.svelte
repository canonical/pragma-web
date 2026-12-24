<script lang="ts" module>
  import {
    machineCollection,
    readHostName,
  } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../lib/columns/index.js";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import type { DataViewsChartType } from "../../lib/pattern/DataViewsChart/index.js";
  import { DataViewsChartWithTable } from "../../lib/pattern/DataViewsChartWithTable/index.js";
  import { DataViewsFilters } from "../../lib/pattern/DataViewsFilters/index.js";
  import { DataViewsPagination } from "../../lib/pattern/DataViewsPagination/index.js";
  import createStoryProvider from "../createStoryProvider.js";
  import type { MachineProviderConfig, StoryWords } from "../types.js";

  /** The table's columns, in every story. */
  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
      { field: "cores", header: "Cores" },
    ],
  });

  const tableProps = {
    columns,
    label: "Machines",
    getRowLabel: readHostName,
  };
</script>

<script lang="ts">
  const {
    chart = { type: "bar", field: "status", label: "Machines by status" },
    rooted = false,
    options,
    messages,
  }: StoryWords & {
    /** What the story chooses of the chart; the statuses' counts by default. */
    chart?:
      | { type: DataViewsChartType; field: string; label: string }
      | undefined;
    /** Draws the part inside a root, between the filters and the pagination. */
    rooted?: boolean | undefined;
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

{#if rooted}<DataViews {provider}><DataViewsFilters /><DataViewsChartWithTable chartProps={chart} {tableProps} /><DataViewsPagination sizes={[5, 10]} /></DataViews>{:else}<DataViewsChartWithTable {provider} chartProps={chart} {tableProps} {messages} />{/if}

<!-- @component
The chart and its table over a provider that asks its source for the
statuses' counts and the cores' range: on their own, in the story's words,
or inside a root beside the filters and the pagination.
-->
