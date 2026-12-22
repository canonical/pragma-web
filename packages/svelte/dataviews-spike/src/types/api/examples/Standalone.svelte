<script lang="ts">
  // Two roots over two providers, words, and a virtualized table of its own.
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import {
    DataViews,
    DataViewsActionBar,
    DataViewsPagination,
    DataViewsSearch,
    DataViewsTable,
  } from "@canonical/dataviews-svelte";
  import { virtualizeRows } from "@canonical/dataviews-svelte/virtualization";
  import { columns } from "./columns.js";
  import type { Machine, machines } from "./machines.js";

  type Provider = DataViewsProvider<
    (typeof machines)["schema"]["fields"],
    Machine
  >;
  let { outer, inner }: { outer: Provider; inner: Provider } = $props();

  const labels = {
    noun: { singular: "machine", plural: "machines" },
    fields: { name: "Hôte" },
  };
  const virtualization = virtualizeRows({ estimatedRowHeight: 32 });
</script>

<DataViews provider={outer} messages={{ search: "Chercher" }} {labels}>
  <DataViewsSearch />
  <DataViewsActionBar indicator={null} />
  <DataViews provider={inner}><DataViewsSearch /></DataViews>
</DataViews>
<DataViewsTable
  provider={inner}
  {columns}
  label="Machines"
  {virtualization}
  messages={{ search: "Chercher" }}
/>
<DataViewsPagination provider={inner} sizes={[10, 20]} />
