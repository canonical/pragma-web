<script lang="ts">
  // `src/routes/machines/+page.svelte`, where `load` fetches.
  import {
    createDataViewsProvider,
    createLoadedSource,
    type LoadedAnswer,
  } from "@canonical/dataviews-core";
  import { DataViews, DataViewsTable } from "@canonical/dataviews-svelte";
  import { useKitNavigation } from "@canonical/dataviews-svelte/kit";
  import { columns } from "./columns.js";
  import { type Machine, machines } from "./machines.js";
  import { capabilities, refreshAll } from "./stubs.js";

  let { data }: { data: { machines: LoadedAnswer<Machine> } } = $props();

  const source = createLoadedSource({
    capabilities,
    // svelte-ignore state_referenced_locally
    loaded: data.machines,
    reload: () => refreshAll(),
  });
  const provider = createDataViewsProvider({
    collection: machines,
    source,
    navigation: useKitNavigation(),
  });
  // The first page is drawn from what the source holds, here and on the server.
  provider.refresh();
  // Each time load answers, its page goes to the source.
  $effect.pre(() => source.accept(data.machines));
</script>

<DataViews {provider}><DataViewsTable {columns} label="Machines" /></DataViews>
