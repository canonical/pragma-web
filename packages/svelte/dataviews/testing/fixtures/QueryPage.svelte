<script lang="ts">
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import { DataViewsFilters } from "../../src/lib/pattern/DataViewsFilters/index.js";
  import { DataViewsQueryBar } from "../../src/lib/pattern/DataViewsQueryBar/index.js";
  import { DataViewsSearch } from "../../src/lib/pattern/DataViewsSearch/index.js";
  import type { FixtureProvider } from "./types.js";

  const { provider }: { provider: FixtureProvider } = $props();
</script>

<DataViews {provider}>
  <DataViewsSearch label="Search machines" />
  <DataViewsFilters primary={["status"]} />
  <DataViewsQueryBar quickFilters={["status", "cores"]} />
</DataViews>

<!-- @component
A page an application might write to query its records: a root around the
search, the filters with one primary field, and the query bar with two quick
filters.
-->
