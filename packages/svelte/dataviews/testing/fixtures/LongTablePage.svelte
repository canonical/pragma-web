<script lang="ts" module>
  import { virtualizeRows } from "../../src/lib/virtualization/index.js";

  const virtualization = virtualizeRows({ estimatedRowHeight: 32 });
</script>

<script lang="ts">
  import { DataViewsTable } from "../../src/lib/pattern/DataViewsTable/index.js";
  import { columns } from "./cells.fixtures.svelte";
  import type { FixtureProvider } from "./types.js";

  const { provider }: { provider: FixtureProvider } = $props();
</script>

<DataViewsTable {provider} {columns} label="Machines" selectable {virtualization} />

<!-- @component
A page an application might write over many records: a selectable table over
a provider of its own, which mounts only the rows near its viewport.
-->
