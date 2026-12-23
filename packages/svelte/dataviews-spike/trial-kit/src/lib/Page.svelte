<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import { beforeNavigate, goto } from "$app/navigation";
  import { page } from "$app/state";
  import {
    DataTableSettingsMenu,
    DataViews,
    DataViewsPagination,
    DataViewsQueryBar,
    DataViewsSavedViews,
    DataViewsTable,
  } from "../../../src/lib/index.js";
  import type {
    Machine,
    machines,
  } from "../../../src/types/api/examples/machines.js";
  import Controls from "./Controls.svelte";
  import { columns } from "./columns.js";

  type Fields = (typeof machines)["schema"]["fields"];
  let {
    provider,
    runs,
  }: { provider: DataViewsProvider<Fields, Machine>; runs: number } = $props();

  // An application that holds the reader on the page, as an unsaved form does.
  beforeNavigate(({ cancel }) => {
    if (document.body.dataset.held) cancel();
  });
</script>

{#snippet settings()}<DataTableSettingsMenu />{/snippet}

<p id="runs">{runs}</p>
<p id="url">{page.url.search}</p>
<a id="away" href="/">Away</a>
<button
  id="modal"
  type="button"
  onclick={() => goto("/photo/7", { shallow: true, reset: false })}
  >Photo over the list</button
>
<DataViews {provider}>
  <Controls />
  <DataViewsQueryBar
    quickFilters={[{ field: "status", arrangement: "button" }]}
  />
  <DataViewsTable {columns} {settings} id="machines" label="Machines">
    <columns.Content column="act">
      {#snippet cell({ record })}Stop {record.name}{/snippet}
    </columns.Content>
  </DataViewsTable>
  <DataViewsPagination />
  {#if provider.views}<DataViewsSavedViews />{/if}
</DataViews>
