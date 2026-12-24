<script lang="ts">
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import { DataViewsActionBar } from "../../src/lib/pattern/DataViewsActionBar/index.js";
  import { DataViewsSortPanel } from "../../src/lib/pattern/DataViewsSortPanel/index.js";
  import { DataViewsTable } from "../../src/lib/pattern/DataViewsTable/index.js";
  import { DataTableSettingsMenu } from "../../src/lib/subcomponent/DataTableSettingsMenu/index.js";
  import { columns, markedHeading } from "./cells.fixtures.svelte";
  import type { FixtureProvider } from "./types.js";

  const { provider }: { provider: FixtureProvider } = $props();
</script>

<DataViews {provider}>
  <DataViewsSortPanel />
  <DataViewsActionBar><button type="button">Archive</button></DataViewsActionBar>
  <DataViewsTable {columns} id="machines" label="Machines" selectable>
    <columns.Content column="status" header={markedHeading} />
    {#snippet settings()}<DataTableSettingsMenu />{/snippet}
  </DataViewsTable>
</DataViews>

<!-- @component
A page an application might write around its records' other controls: a root
around the sort panel, the action bar with one action, and a selectable
table with its settings menu, one of whose
headings the application draws.
-->
