<script lang="ts" module>
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../lib/columns/index.js";

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host", resizable: true, hideable: false },
      { field: "status", header: "Status" },
      { field: "cores", header: "Cores" },
      { field: "owner", header: "Owner" },
    ],
  });
</script>

<script lang="ts">
  import {
    createMemoryNavigation,
    type ViewDraft,
  } from "@canonical/dataviews-core";
  import {
    createIndexedDBViewStore,
    type IndexedDBFactory,
  } from "@canonical/dataviews-core/indexeddb";
  import { Button } from "../../lib/common/Button/index.js";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import { DataViewsFilters } from "../../lib/pattern/DataViewsFilters/index.js";
  import { DataViewsPagination } from "../../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsSavedViews } from "../../lib/pattern/DataViewsSavedViews/index.js";
  import { DataViewsTable } from "../../lib/pattern/DataViewsTable/index.js";
  import createStoryProvider from "../createStoryProvider.js";
  import QueryInTheLocation from "../QueryInTheLocation.svelte";
  import type { StoryWords } from "../types.js";

  const {
    seed = [],
    indexedDB = globalThis.indexedDB,
    changed,
    located = false,
    messages,
    ...rest
  }: StoryWords & {
    /** The views the story's store holds as it opens. */
    seed?: readonly ViewDraft[] | undefined;
    /** The storage the store is kept in: the browser's by default. */
    indexedDB?: IndexedDBFactory | undefined;
    /** Draws a button that changes this view as another tab would. */
    changed?: ViewDraft | undefined;
    /** Keeps the query in a location, and shows it. */
    located?: boolean | undefined;
    /** The part's own props. */
    label?: string | undefined;
  } = $props();

  // One database for each story drawn, so no story reads another's views.
  // svelte-ignore state_referenced_locally
  const scope = {
    indexedDB,
    database: `dataviews-story-views-${Math.random().toString(36).slice(2)}`,
    collection: "machines",
    partition: null,
  };
  const store = createIndexedDBViewStore(scope);
  /** What another tab over the same storage holds. */
  const other = createIndexedDBViewStore(scope);
  // svelte-ignore state_referenced_locally
  const navigation = located ? createMemoryNavigation() : undefined;
  // Built once, as an application builds its own.
  const provider = createStoryProvider({
    query: "page=1&size=5",
    store,
    ...(navigation === undefined ? {} : { navigation: () => navigation }),
  });

  // Seeds the store once the story is on the page, and deletes its database
  // as the story leaves: the store closes its connection when that happens.
  $effect(() => {
    for (const draft of seed) {
      // Storage the browser refuses is the control's to report.
      store.create(draft).catch(() => {});
    }
    return () => {
      globalThis.indexedDB?.deleteDatabase(scope.database);
    };
  });

  /**
   * Change the view as another tab would, from beside the collection. The
   * button is busy until the change is stored.
   */
  let isChanging = $state(false);
  const changeElsewhere = async (view: ViewDraft): Promise<void> => {
    isChanging = true;
    try {
      const found = await other.get(view.id);
      if (found.status === "found") {
        await other.update(found.view, { query: "status=pending" });
      }
    } finally {
      isChanging = false;
    }
  };
</script>

<DataViews {provider} {messages}><DataViewsSavedViews {...rest} /><DataViewsFilters />{#if changed}<Button type="button" importance="secondary" aria-busy={isChanging} onclick={() => changeElsewhere(changed)}>Change it in another tab</Button>{/if}{#if navigation}<QueryInTheLocation {navigation} />{/if}<DataViewsTable id="machines" {provider} {columns} label="Machines" {messages} /><DataViewsPagination sizes={[5, 10, 25]} /></DataViews>

<!-- @component
The machines over a story's own saved-view store, seeded as given: the root,
its saved views and the parts the views change.
-->
