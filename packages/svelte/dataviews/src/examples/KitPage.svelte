<script lang="ts">
  // `src/routes/machines/+page.svelte`, where `load` fetches.
  import {
    createDataViewsProvider,
    type LoadedAnswer,
  } from "@canonical/dataviews-core";
  import { DataViews, DataViewsTable } from "@canonical/dataviews-svelte";
  import {
    useKitNavigation,
    useLoadedSource,
  } from "@canonical/dataviews-svelte/kit";
  import { columns } from "./columns.js";
  import { type Machine, machines } from "./machines.js";
  import { capabilities } from "./source.js";

  let { data }: { data: { machines: LoadedAnswer<Machine> } } = $props();

  const provider = createDataViewsProvider({
    collection: machines,
    source: useLoadedSource(() => data.machines, { capabilities }),
    navigation: useKitNavigation(),
  });
</script>

<DataViews {provider}><DataViewsTable {columns} label="Machines" /></DataViews>
