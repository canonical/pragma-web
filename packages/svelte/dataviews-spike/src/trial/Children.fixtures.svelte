<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import { type Machine, machines } from "../types/api/examples/machines.js";
  import ChildrenTable from "./ChildrenTable.svelte";
  import Column from "./Column.svelte";
  import DataViews from "./DataViews.svelte";

  type Fields = (typeof machines)["schema"]["fields"];
  type Name = "name" | "status" | "label";
  let {
    provider,
    status = true,
    order,
  }: {
    provider: DataViewsProvider<Fields, Machine>;
    status?: boolean;
    order?: readonly Name[];
  } = $props();
</script>

<DataViews {provider}>
  <ChildrenTable label="Machines">
    {#if order}
      {#each order as field (field)}
        <Column collection={machines} {field} />
      {/each}
    {:else}
      <Column collection={machines} field="name" header="Host" />
      {#if status}
        <Column collection={machines} field="status">
          {#snippet header()}<b>Status</b>{/snippet}
          {#snippet cell({ value })}{value.toUpperCase()}{/snippet}
        </Column>
      {/if}
      <Column collection={machines} field="label" header="Label" />
    {/if}
  </ChildrenTable>
</DataViews>
