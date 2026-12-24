<script lang="ts">
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import { DataViewsSortPanel } from "../../src/lib/pattern/DataViewsSortPanel/index.js";
  import { DataViewsTable } from "../../src/lib/pattern/DataViewsTable/index.js";
  import { DataTableSettingsMenu } from "../../src/lib/subcomponent/DataTableSettingsMenu/index.js";
  import { columns, markedHeading } from "./cells.fixtures.svelte";
  import type { FixtureProvider } from "./types.js";

  const { provider }: { provider: FixtureProvider } = $props();
</script>

<DataViews {provider}>
  <DataViewsSortPanel />
  <DataViewsTable {columns} id="machines" label="Machines">
    <columns.Content column="status" header={markedHeading} />
    {#snippet settings()}<DataTableSettingsMenu />{/snippet}
  </DataViewsTable>
</DataViews>

<!-- @component
A page an application might write around its records' other controls: a root
around the sort panel and a table with its settings menu, one of whose
headings the application draws.
-->
