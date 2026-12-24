<script lang="ts" module>
  import {
    machineCollection,
    readHostName,
  } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../lib/columns/index.js";
  import { DataViewsCards } from "../../lib/pattern/DataViewsCards/index.js";
  import createStoryProvider from "../createStoryProvider.js";
  import type { MachineProviderConfig, StoryWords } from "../types.js";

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
    options,
    messages,
  }: StoryWords & {
    /** The cards' accessible name. */
    label: string;
    /** The id of the column that heads each card. */
    title: string;
    selectable?: boolean | undefined;
    /** Draws the status by a cell of its own, over three columns. */
    shouted?: boolean | undefined;
    /** How the story sets its provider up. */
    options?: MachineProviderConfig | undefined;
  } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider(options);
</script>

{#if shouted}<DataViewsCards {provider} columns={shoutedColumns} {title} {label} {selectable} getRowLabel={readHostName} {messages}><shoutedColumns.Content column="status">{#snippet cell({ value, record })}<span title={record.note}>{value.toUpperCase()}</span>{/snippet}</shoutedColumns.Content></DataViewsCards>{:else}<DataViewsCards {provider} {columns} {title} {label} {selectable} getRowLabel={readHostName} {messages} />{/if}

<!-- @component
The cards over a provider bound to the story's own source, each named by its
host.
-->
