<script lang="ts" module>
  import {
    createArraySource,
    createDataViewsProvider,
    createRequestNavigation,
  } from "@canonical/dataviews-core";
  import {
    barMachineCollection,
    barMachines,
  } from "@canonical/dataviews-core/testing";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import { DataViewsQueryBar } from "../../lib/pattern/DataViewsQueryBar/index.js";
  import type { BarStoryArgs } from "./types.js";
</script>

<script lang="ts">
  const {
    href,
    messages,
    ...bar
  }: BarStoryArgs & {
    /** The address the page is drawn at; in memory without one. */
    href?: string | undefined;
  } = $props();

  // Built once, as a server builds one for a request.
  // svelte-ignore state_referenced_locally
  const provider = createDataViewsProvider({
    collection: barMachineCollection,
    source: createArraySource({
      rows: barMachines,
      collection: barMachineCollection,
      searchFields: ["hostname"],
    }),
    ...(href === undefined
      ? { initialState: { query: "status=deployed&q=web" } }
      : { navigation: createRequestNavigation({ url: href }) }),
  });
</script>

<DataViews {provider} {messages}><DataViewsQueryBar {...bar} /></DataViews>

<!-- @component
The query bar alone over the machines, at an address or in memory: the page a
server draws for a story without scripts.
-->
