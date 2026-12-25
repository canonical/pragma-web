<script lang="ts" module>
  import {
    machineCollection,
    readHostName,
  } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../lib/columns/index.js";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import { DataViewsCards } from "../../lib/pattern/DataViewsCards/index.js";
  import { DataViewsPagination } from "../../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsSortPanel } from "../../lib/pattern/DataViewsSortPanel/index.js";
  import createStoryProvider from "../createStoryProvider.js";
  import type { MachineProviderConfig, StoryNames } from "../types.js";

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
      { field: "region", header: "Region" },
      { field: "cores", header: "Cores" },
      { field: "owner", header: "Owner" },
    ],
  });

  const shoutedColumns = createColumns({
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
    label,
    title,
    selectable,
    shouted = false,
    beside,
    options,
    messages,
    labels,
  }: StoryNames & {
    /** The cards' accessible name. */
    label: string;
    /** The id of the column that heads each card. */
    title: string;
    selectable?: boolean | undefined;
    /** Draws the status by a cell of its own, over three columns. */
    shouted?: boolean | undefined;
    /**
     * Draws the cards inside a root, before its pagination, and after the
     * sort panel where the story asks for it too.
     */
    beside?: "pagination" | "sort panel and pagination" | undefined;
    /** How the story sets its provider up. */
    options?: MachineProviderConfig | undefined;
  } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider(options);
</script>

{#if beside !== undefined}<DataViews {provider} {messages} {labels}>{#if beside === "sort panel and pagination"}<DataViewsSortPanel />{/if}<DataViewsCards {columns} {title} {label} {selectable} getRowLabel={readHostName} /><DataViewsPagination sizes={[5, 10]} /></DataViews>{:else if shouted}<DataViewsCards {provider} columns={shoutedColumns} {title} {label} {selectable} getRowLabel={readHostName} {messages} {labels}><shoutedColumns.Content column="status">{#snippet cell({ value, record })}<span title={record.note}>{value.toUpperCase()}</span>{/snippet}</shoutedColumns.Content></DataViewsCards>{:else}<DataViewsCards {provider} {columns} {title} {label} {selectable} getRowLabel={readHostName} {messages} {labels} />{/if}

<!-- @component
The cards over a provider bound to the story's own source, each named by its
host: on their own, in the story's words, or inside a root beside the
pagination and the sort panel.
-->
