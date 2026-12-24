<script lang="ts">
  import {
    createDataViewsProvider,
    type LoadedAnswer,
  } from "@canonical/dataviews-core";
  import {
    DataTableSettingsMenu,
    DataViews,
    DataViewsPagination,
    DataViewsQueryBar,
    DataViewsTable,
  } from "@canonical/dataviews-svelte";
  import {
    useKitNavigation,
    useLoadedSource,
  } from "@canonical/dataviews-svelte/kit";
  import {
    capabilities,
    columns,
    type Machine,
    machines,
  } from "../lib/machines.js";
  import "../app.css";

  const { data }: { data: { machines: LoadedAnswer<Machine>; runs: number } } =
    $props();

  // A constant: `$state` would hand the root a copy, which it refuses.
  const provider = createDataViewsProvider({
    collection: machines,
    source: useLoadedSource(() => data.machines, { capabilities }),
    navigation: useKitNavigation(),
  });
</script>

<DataViews {provider}>
  <DataViewsQueryBar />
  <DataViewsTable {columns} id="machines" label="Machines">
    {#snippet settings()}<DataTableSettingsMenu />{/snippet}
  </DataViewsTable>
  <DataViewsPagination />
  <p>
    <button type="button" onclick={() => provider.refresh()}>Refresh</button>
    Loaded <output>{data.runs}</output>
  </p>
</DataViews>
