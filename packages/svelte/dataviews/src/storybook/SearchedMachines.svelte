<script lang="ts" module>
  import type { NavigationAdapter } from "@canonical/dataviews-core";
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import type { ComponentProps } from "svelte";
  import { createColumns } from "../lib/columns/index.js";
  import { DataViews } from "../lib/pattern/DataViews/index.js";
  import { DataViewsSearch } from "../lib/pattern/DataViewsSearch/index.js";
  import { DataViewsTable } from "../lib/pattern/DataViewsTable/index.js";
  import createStoryProvider from "./createStoryProvider.js";
  import QueryInTheLocation from "./QueryInTheLocation.svelte";
  import type { MachineProviderConfig, StoryWords } from "./types.js";

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
      { field: "owner", header: "Owner" },
    ],
  });
</script>

<script lang="ts">
  const {
    options,
    navigation,
    messages,
    ...search
  }: StoryWords &
    ComponentProps<typeof DataViewsSearch> & {
      /** How the story sets its provider up. */
      options?: Omit<MachineProviderConfig, "navigation"> | undefined;
      /** The location the query lives in, shown beside the search. */
      navigation?: NavigationAdapter | undefined;
    } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider({
    ...options,
    ...(navigation === undefined ? {} : { navigation: () => navigation }),
  });
</script>

<DataViews {provider} {messages}><DataViewsSearch {...search} />{#if navigation !== undefined}<QueryInTheLocation {navigation} />{/if}<DataViewsTable {provider} {columns} label="Machines" {messages} /></DataViews>

<!-- @component
A composed collection: a root, its search and its table, in its words.
-->
