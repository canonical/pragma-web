<script lang="ts">
  // Each fault compiles, or would from an untyped caller, and throws.
  import {
    createArraySource,
    createCollection,
    createDataViewsProvider,
  } from "@canonical/dataviews-core";
  import { columns } from "./columns.js";
  import createColumns from "./createColumns.js";
  import createMachineProvider from "./createMachineProvider.js";
  import DataViews from "./DataViews.svelte";
  import Table from "./Table.svelte";

  let { fault }: { fault: "outside" | "list" | "collection" | "extra" } =
    $props();

  const zones = createCollection({
    identify: (zone: { id: string; name: string }) => zone.id,
    fields: [{ field: "name", kind: "text" }],
  });
  const zoneProvider = createDataViewsProvider({
    collection: zones,
    source: createArraySource({ collection: zones, rows: [] }),
  });
  const zoneColumns = createColumns({
    collection: zones,
    columns: [{ field: "name" }],
  });
  const provider = createMachineProvider("size=5");
</script>

{#if fault === "outside"}
  <columns.Content column="status" />
{:else if fault === "list"}
  <DataViews {provider}>
    <Table {columns} label="Machines"><zoneColumns.Content column="name" /></Table>
  </DataViews>
{:else if fault === "collection"}
  <DataViews provider={zoneProvider}><Table {columns} label="Zones" /></DataViews>
{:else}
  <DataViews {provider}><Table {columns} label="Machines" /></DataViews>
{/if}
