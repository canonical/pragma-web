<script lang="ts" module>
  import {
    machineCollection,
    readHostName,
  } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../lib/columns/index.js";

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name" },
      { field: "status" },
      { field: "cores" },
      { field: "owner" },
    ],
  });
</script>

<script lang="ts">
  import {
    createMemoryNavigation,
    type ViewDraft,
  } from "@canonical/dataviews-core";
  import { createIndexedDBViewStore } from "@canonical/dataviews-core/indexeddb";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import { DataViewsActionBar } from "../../lib/pattern/DataViewsActionBar/index.js";
  import { DataViewsFilters } from "../../lib/pattern/DataViewsFilters/index.js";
  import { DataViewsPagination } from "../../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsSavedViews } from "../../lib/pattern/DataViewsSavedViews/index.js";
  import { DataViewsSearch } from "../../lib/pattern/DataViewsSearch/index.js";
  import { DataViewsTable } from "../../lib/pattern/DataViewsTable/index.js";
  import createStoryProvider from "../createStoryProvider.js";
  import QueryInTheLocation from "../QueryInTheLocation.svelte";
  import type { StoryNames } from "../types.js";
  import StartOver from "./StartOver.svelte";

  const {
    params,
    views,
    select = [],
    between = "location",
    messages,
    labels,
  }: StoryNames & {
    /** The query the location arrives carrying; none where left out. */
    params?: string | undefined;
    /** The saved views the screen's store opens with; no store where left out. */
    views?: readonly ViewDraft[] | undefined;
    /** The machines selected as the story opens. */
    select?: readonly string[] | undefined;
    /** What stands between the filters and the table. */
    between?: "location" | "start-over" | "nothing" | undefined;
  } = $props();

  // svelte-ignore state_referenced_locally
  const navigation = createMemoryNavigation(
    params === undefined ? undefined : { params },
  );
  // One database for each story drawn, so no story reads another's views.
  const database = `dataviews-story-views-${Math.random().toString(36).slice(2)}`;
  // svelte-ignore state_referenced_locally
  const store =
    views === undefined
      ? undefined
      : createIndexedDBViewStore({
          indexedDB: globalThis.indexedDB,
          database,
          collection: "machines",
          partition: null,
        });
  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider({
    query: "page=1&size=5",
    navigation: () => navigation,
    prepare: (built) => {
      built.store.selection.add(select);
    },
    ...(store === undefined ? {} : { store }),
  });

  // Seeds the store once the story is on the page, and deletes its database
  // as the story leaves.
  $effect(() => {
    if (store === undefined) return;
    for (const draft of views ?? []) {
      // Storage the browser refuses is the control's to report.
      store.create(draft).catch(() => {});
    }
    return () => {
      globalThis.indexedDB?.deleteDatabase(database);
    };
  });
</script>

<DataViews {provider} {messages} {labels}>{#if provider.views !== null}<DataViewsSavedViews />{/if}<DataViewsSearch label="Search machines" /><DataViewsFilters />{#if between === "location"}<QueryInTheLocation {navigation} />{:else if between === "start-over"}<StartOver store={provider.store} />{/if}<DataViewsTable {columns} label="Machines" selectable getRowLabel={readHostName} /><DataViewsPagination sizes={[5, 10, 25]} /><DataViewsActionBar /></DataViews>

<!-- @component
The root and its parts over one provider, as an application lays them out:
the saved views where the provider keeps some, the search, the filters, the
table, the pagination bar and the action bar, over a location held in memory.
-->
