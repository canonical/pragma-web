<script lang="ts">
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import { DataViewsSortPanel } from "../../src/lib/pattern/DataViewsSortPanel/index.js";
  import type { FixtureProvider } from "./types.js";

  const { provider }: { provider: FixtureProvider } = $props();
</script>

<DataViews {provider}>
  <DataViewsSortPanel />
</DataViews>

<!-- @component
A page an application might write around its records' other controls: a root
around the sort panel.
-->
