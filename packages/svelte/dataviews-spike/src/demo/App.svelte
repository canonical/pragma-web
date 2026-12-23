<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import {
    DataViews,
    DataViewsFilters,
    DataViewsPagination,
    DataViewsTable,
  } from "../lib/index.js";
  import type { Block, blocks } from "./collection.js";
  import { columns } from "./columns.js";
  import SelectedCount from "./SelectedCount.svelte";

  type Fields = (typeof blocks)["schema"]["fields"];

  let { provider }: { provider: DataViewsProvider<Fields, Block> } = $props();
</script>

<h1>Design system blocks</h1>
<DataViews {provider}>
  <DataViewsFilters />
  <DataViewsTable
    {columns}
    label="Blocks"
    selectable
    getRowLabel={(block) => block.name}
  >
    <columns.Content column="kind">
      {#snippet cell({ value })}<strong class="kind-{value}">{value}</strong
        >{/snippet}
    </columns.Content>
    <columns.Content column="implementations">
      {#snippet cell({ value, record })}{value === 0
          ? "Nowhere"
          : record.libraries.join(", ")}{/snippet}
    </columns.Content>
  </DataViewsTable>
  <DataViewsPagination />
  <SelectedCount />
</DataViews>
