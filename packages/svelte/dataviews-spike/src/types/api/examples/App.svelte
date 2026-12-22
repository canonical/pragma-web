<script lang="ts">
  // React's `ConnectedParts` story, whole.
  import {
    createArraySource,
    createDataViewsProvider,
    createWindowNavigation,
  } from "@canonical/dataviews-core";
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
