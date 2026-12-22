<script lang="ts">
  import {
    createDataViewsProvider,
    createLoadedSource,
    encodeQuery,
    type Source,
  } from "@canonical/dataviews-core";
  import { capabilities } from "../../../../src/trial/readMachines.js";
  import {
    type Machine,
    machines,
  } from "../../../../src/types/api/examples/machines.js";
  import Page from "../../lib/Page.svelte";
  import useKitNavigation from "../../lib/useKitNavigation.svelte.js";

  let { data } = $props();

  // The first page is load's; every other the source fetches itself.
  const rows: Source<Machine> = {
    capabilities,
    execute({ slice, window }, deliver) {
      const controller = new AbortController();
      const params = encodeQuery({ schema: machines.schema, slice, window });
      fetch(`/rows?${params}`, { signal: controller.signal })
        .then((response) => response.json())
        .then(
          ({ page }) => deliver({ status: "succeeded", page }),
          () => {},
        );
      return () => controller.abort();
    },
  };
  const provider = createDataViewsProvider({
    collection: machines,
    // svelte-ignore state_referenced_locally
    source: createLoadedSource({ loaded: data.machines, source: rows }),
    navigation: useKitNavigation({ shallow: true }),
  });
  // The first page is drawn from what the source holds, here and on the server.
  provider.refresh();
</script>

<Page {provider} runs={data.runs} />
