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
  import { capabilities } from "./stubs.js";

  let { data }: { data: { machines: LoadedAnswer<Machine> } } = $props();

  const provider = createDataViewsProvider({
    collection: machines,
    source: useLoadedSource(() => data.machines, { capabilities }),
    navigation: useKitNavigation(),
  });
  // The first page is drawn from what the source holds, here and on the server.
  provider.refresh();
</script>

<DataViews {provider}><DataViewsTable {columns} label="Machines" /></DataViews>
