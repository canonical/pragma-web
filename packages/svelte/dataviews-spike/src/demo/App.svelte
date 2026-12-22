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

  let {
    provider,
    control,
  }: {
    provider: DataViewsProvider<Fields, Block>;
    control: "checkboxes" | "field";
  } = $props();
</script>

<h1>Design system blocks</h1>
<DataViews {provider}>
  <DataViewsFilters labels={{ kind: "Kind" }} {control} />
  <DataViewsTable
    {columns}
    label="Blocks"
    selectable
    getRowLabel={(block) => block.name}
  >
    {#snippet kind({ value })}<strong class={`kind-${value}`}>{value}</strong
      >{/snippet}
    {#snippet implementations({ value, record })}{value === 0
        ? "Nowhere"
        : record.libraries.join(", ")}{/snippet}
  </DataViewsTable>
  <DataViewsPagination />
  <SelectedCount />
</DataViews>
