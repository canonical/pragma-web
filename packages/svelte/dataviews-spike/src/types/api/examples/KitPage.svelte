<script lang="ts">
  // `src/routes/machines/+page.svelte`, where `load` fetches.
  import { createDataViewsProvider } from "@canonical/dataviews-core";
  import { DataViews, DataViewsTable } from "@canonical/dataviews-svelte";
  import { createKitNavigation } from "@canonical/dataviews-svelte/kit";
  import type { LoadedPage } from "../coreAdditions.js";
  import { columns } from "./columns.js";
  import { type Machine, machines } from "./machines.js";
  import { capabilities, createLoadedSource, refreshAll } from "./stubs.js";

  let { data }: { data: { machines: LoadedPage<Machine> } } = $props();

  const source = createLoadedSource({
    capabilities,
    // svelte-ignore state_referenced_locally
    loaded: data.machines,
    reload: () => void refreshAll(),
  });
  const provider = createDataViewsProvider({
    collection: machines,
    source,
    navigation: createKitNavigation(),
  });
  // The first page is drawn from what the source holds, here and on the server.
  provider.refresh();
  // Each time load answers, its page goes to the source.
  $effect.pre(() => source.accept(data.machines));
</script>

<DataViews {provider}><DataViewsTable {columns} label="Machines" /></DataViews>
