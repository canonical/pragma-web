<script lang="ts">
  // Every part of a page over local records, with saved views.
  import {
    createArraySource,
    createDataViewsProvider,
    createSavedViews,
    createWindowNavigation,
  } from "@canonical/dataviews-core";
  import { createIndexedDBViewStore } from "@canonical/dataviews-core/indexeddb";
  import {
    DataTableSettingsMenu,
    DataViews,
    DataViewsActionBar,
    DataViewsFilters,
    DataViewsPagination,
    DataViewsSavedViews,
    DataViewsSearch,
    DataViewsTable,
  } from "@canonical/dataviews-svelte";
  import { columns } from "./columns.js";
  import { machines, rows } from "./machines.js";
  import ResetLink from "./ResetLink.svelte";
  import StopButton from "./StopButton.svelte";

  const store = createIndexedDBViewStore({
    indexedDB: globalThis.indexedDB,
    database: "machines-views",
    collection: "machines",
    partition: null,
  });
  const provider = createDataViewsProvider({
    collection: machines,
    source: createArraySource({
      collection: machines,
      rows,
      searchFields: ["name"],
    }),
    navigation: createWindowNavigation(),
    views: createSavedViews(store),
    persistor: store,
  });
</script>

<DataViews {provider}>
  <DataViewsSavedViews />
  <DataViewsSearch label="Search machines" />
  <DataViewsFilters primary={["status"]} />
  <ResetLink />
  <DataViewsTable
    {columns}
    id="machines"
    label="Machines"
    class="machines"
    selectable
    getRowLabel={(machine) => machine.name}
    tableProps={{ class: "dense" }}
  >
    <columns.Content column="status">
      {#snippet header({ text })}<strong>{text}</strong>{/snippet}
      {#snippet cell({ value, selected })}
        <span class={["status", value, { selected }]}>{value}</span>
      {/snippet}
    </columns.Content>
    <columns.Content column="spec.cores">
      {#snippet cell({ value })}{value.toFixed(0)}{/snippet}
    </columns.Content>
    <columns.Content column="act">
      {#snippet cell({ record })}<a href="/{record.id}">Open</a>{/snippet}
    </columns.Content>
    {#snippet settings()}<DataTableSettingsMenu />{/snippet}
    {#snippet status(shown)}{shown.status}{/snippet}
  </DataViewsTable>
  <DataViewsPagination sizes={[5, 10, 25]} />
  <DataViewsActionBar><StopButton /></DataViewsActionBar>
</DataViews>
