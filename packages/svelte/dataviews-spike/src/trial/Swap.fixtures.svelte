<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import type { Machine, machines } from "../types/api/examples/machines.js";
  import { columns } from "./columns.js";
  import DataViews from "./DataViews.svelte";
  import Table from "./Table.svelte";

  type Fields = (typeof machines)["schema"]["fields"];
  let {
    provider,
    compact = false,
    turn = 0,
    second = false,
    column = "label",
    extra = true,
  }: {
    provider: DataViewsProvider<Fields, Machine>;
    compact?: boolean;
    turn?: number;
    second?: boolean;
    column?: "label" | "name";
    extra?: boolean;
  } = $props();
</script>

<DataViews {provider}>
  <Table {columns} label="Machines">
    {#if compact}
      <columns.Content column="status">
        {#snippet cell()}COMPACT{/snippet}
      </columns.Content>
    {:else}
      <columns.Content column="status">
        {#snippet cell()}FULL{/snippet}
      </columns.Content>
    {/if}
    {#key turn}
      <columns.Content column="spec.cores">
        {#snippet cell({ value })}{value} at {turn}{/snippet}
      </columns.Content>
    {/key}
    {#if second}
      <columns.Content column="status">
        {#snippet cell()}SECOND{/snippet}
      </columns.Content>
    {/if}
    <columns.Content {column}>
      {#snippet cell()}MOVES{/snippet}
    </columns.Content>
    {#if extra}
      <columns.Content column="act">
        {#snippet cell({ record })}Stop {record.name}{/snippet}
      </columns.Content>
    {/if}
  </Table>
</DataViews>
