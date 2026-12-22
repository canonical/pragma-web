<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import type { Machine, machines } from "../types/api/examples/machines.js";
  import DataViews from "./DataViews.svelte";
  import Filters from "./Filters.fixtures.svelte";

  type Fields = (typeof machines)["schema"]["fields"];
  let { provider }: { provider: DataViewsProvider<Fields, Machine> } = $props();
</script>

<DataViews {provider}><Filters /></DataViews>
