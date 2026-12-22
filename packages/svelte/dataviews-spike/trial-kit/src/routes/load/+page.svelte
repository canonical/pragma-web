<script lang="ts">
  import { createDataViewsProvider } from "@canonical/dataviews-core";
  import { refreshAll } from "$app/navigation";
  import createLoadedSource from "../../../../src/trial/createLoadedSource.js";
  import { capabilities } from "../../../../src/trial/readMachines.js";
  import { machines } from "../../../../src/types/api/examples/machines.js";
  import createKitNavigation from "../../lib/createKitNavigation.js";
  import Page from "../../lib/Page.svelte";

  let { data } = $props();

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

<Page {provider} runs={data.runs} />
