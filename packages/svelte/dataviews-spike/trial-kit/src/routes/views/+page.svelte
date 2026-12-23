<script lang="ts">
  import {
    createDataViewsProvider,
    createSavedViews,
  } from "@canonical/dataviews-core";
  import { createIndexedDBViewStore } from "@canonical/dataviews-core/indexeddb";
  import { machines } from "../../../../src/types/api/examples/machines.js";
  import Page from "../../lib/Page.svelte";
  import { capabilities } from "../../lib/readMachines.js";
  import useKitNavigation from "../../lib/useKitNavigation.svelte.js";
  import useLoadedSource from "../../lib/useLoadedSource.svelte.js";

  let { data } = $props();

  const provider = createDataViewsProvider({
    collection: machines,
    source: useLoadedSource(() => data.machines, { capabilities }),
    navigation: useKitNavigation(),
    views: createSavedViews(
      createIndexedDBViewStore({
        indexedDB: globalThis.indexedDB,
        database: "trial",
        collection: "machines",
        partition: "reader",
      }),
    ),
  });
</script>

<Page {provider} runs={data.runs} />
