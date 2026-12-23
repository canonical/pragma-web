<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import {
    DataTableSettingsMenu,
    DataViews,
    DataViewsQueryBar,
    DataViewsSortPanel,
    DataViewsTable,
  } from "../lib/index.js";
  import type { Block, blocks } from "./collection.js";
  import { columns } from "./columns.js";

  type Fields = (typeof blocks)["schema"]["fields"];

  let { provider }: { provider: DataViewsProvider<Fields, Block> } = $props();
</script>

{#snippet settings()}<DataTableSettingsMenu />{/snippet}

<button type="button">Before</button>
<DataViews {provider}>
  <DataViewsQueryBar quickFilters={[{ field: "tier", arrangement: "button" }]} />
  <DataViewsSortPanel />
  <DataViewsTable {columns} id="blocks" label="Blocks" {settings} />
</DataViews>
