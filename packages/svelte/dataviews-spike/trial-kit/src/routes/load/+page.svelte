<script lang="ts">
  import { createDataViewsProvider } from "@canonical/dataviews-core";
  import { capabilities } from "../../../../src/trial/readMachines.js";
  import { machines } from "../../../../src/types/api/examples/machines.js";
  import Page from "../../lib/Page.svelte";
  import useKitNavigation from "../../lib/useKitNavigation.svelte.js";
  import useLoadedSource from "../../lib/useLoadedSource.svelte.js";

  let { data } = $props();

  const provider = createDataViewsProvider({
    collection: machines,
    source: useLoadedSource(() => data.machines, { capabilities }),
    navigation: useKitNavigation(),
  });
  // The first page is drawn from what the source holds, here and on the server.
  provider.refresh();
</script>

<Page {provider} runs={data.runs} />
