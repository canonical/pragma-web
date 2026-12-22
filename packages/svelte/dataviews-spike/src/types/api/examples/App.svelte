<script lang="ts">
  // React's `ConnectedParts` story, whole.
  import {
    createArraySource,
    createDataViewsProvider,
    createWindowNavigation,
  } from "@canonical/dataviews-core";
  import {
    DataTableColumnContent,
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

  const provider = createDataViewsProvider({
    collection: machines,
    source: createArraySource({ collection: machines, rows }),
    navigation: createWindowNavigation(),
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
    <DataTableColumnContent {columns} column="status">
      {#snippet header({ text })}<strong>{text}</strong>{/snippet}
      {#snippet cell({ value, selected })}
        <span class={["status", value, { selected }]}>{value}</span>
      {/snippet}
    </DataTableColumnContent>
    <DataTableColumnContent {columns} column="spec.cores">
      {#snippet cell({ value })}{value.toFixed(0)}{/snippet}
    </DataTableColumnContent>
    {#snippet settings()}<DataTableSettingsMenu />{/snippet}
    {#snippet status(shown)}{shown.status}{/snippet}
  </DataViewsTable>
  <DataViewsPagination sizes={[5, 10, 25]} />
  <DataViewsActionBar><StopButton /></DataViewsActionBar>
</DataViews>
