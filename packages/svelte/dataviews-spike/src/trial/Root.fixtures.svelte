<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import type { Machine, machines } from "../types/api/examples/machines.js";
  import DataViews from "./DataViews.svelte";
  import Scope from "./Scope.fixtures.svelte";

  type Fields = (typeof machines)["schema"]["fields"];
  let {
    provider,
    inner,
    runs = {},
  }: {
    provider: DataViewsProvider<Fields, Machine>;
    inner?: DataViewsProvider<Fields, Machine>;
    runs?: Record<string, number>;
  } = $props();
</script>

<DataViews {provider}>
  <Scope {runs} />
  {#if inner}
    <DataViews provider={inner}>
      <section><Scope runs={{}} /></section>
    </DataViews>
  {/if}
</DataViews>
