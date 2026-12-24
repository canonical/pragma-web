<script lang="ts" module>
  import {
    createArraySource,
    createDataViewsProvider,
  } from "@canonical/dataviews-core";
  import {
    storyWorkloads,
    workloadCollection,
  } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../lib/columns/index.js";
  import { DataViewsTable } from "../lib/pattern/DataViewsTable/index.js";

  const columns = createColumns({
    collection: workloadCollection,
    columns: [
      { field: "name" },
      { field: "type" },
      { field: "image" },
      { field: "cores" },
      { field: "host.region" },
      { id: "runs", header: "Runs" },
    ],
  });
</script>

<script lang="ts">
  /** The table's accessible name. */
  const { label }: { label: string } = $props();

  // Built once, as an application builds its own.
  const provider = createDataViewsProvider({
    collection: workloadCollection,
    source: createArraySource({
      rows: storyWorkloads,
      collection: workloadCollection,
    }),
  });
</script>

<DataViewsTable {provider} {columns} {label} selectable getRowLabel={(workload) => `${workload.name} (${workload.type})`}><columns.Content column="runs">{#snippet cell({ record })}{record.type === "container" ? `from ${record.image}` : `on ${record.cores} cores`}{/snippet}</columns.Content></DataViewsTable>

<!-- @component
Instances of two types in one table: a field that applies to one type alone
shows a dash on the others, and a column over no field draws its record.
-->
