<script lang="ts" module>
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../lib/columns/index.js";
  import { DataViews } from "../lib/pattern/DataViews/index.js";
  import { DataViewsPagination } from "../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsTable } from "../lib/pattern/DataViewsTable/index.js";
  import createStoryProvider from "./createStoryProvider.js";
  import type { MachineProviderConfig, StoryNames } from "./types.js";

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
      { field: "owner", header: "Owner" },
    ],
  });
</script>

<script lang="ts">
  const {
    options,
    messages,
    labels,
    label,
    sizes,
  }: StoryNames & {
    /** How the story sets its provider up. */
    options?: MachineProviderConfig | undefined;
    /** The pagination landmark's name. */
    label?: string | undefined;
    /** The page sizes offered. */
    sizes?: readonly number[] | undefined;
  } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider(options);
</script>

<DataViews {provider} {messages} {labels}><DataViewsTable {columns} label="Machines" /><DataViewsPagination {label} {sizes} /></DataViews>

<!-- @component
The machines in a root, with the pagination beside the table: the composition
an application writes.
-->
