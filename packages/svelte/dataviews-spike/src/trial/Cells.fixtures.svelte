<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import type { Machine, machines } from "../types/api/examples/machines.js";
  import { columns } from "./columns.js";
  import DataViews from "./DataViews.svelte";
  import Table from "./Table.svelte";

  type Fields = (typeof machines)["schema"]["fields"];
  let {
    provider,
    drawn = true,
  }: { provider: DataViewsProvider<Fields, Machine>; drawn?: boolean } =
    $props();

  const takesStatus = (status: Machine["status"]) => status.toUpperCase();
  const takesNumber = (cores: number) => cores.toFixed(1);
</script>

<DataViews {provider}>
  <Table {columns} id="machines" label="Machines">
    <columns.Content column="label">
      {#snippet cell({ value })}<i>{value.trim()}</i>{/snippet}
    </columns.Content>
    {#if drawn}
      <columns.Content column="status">
        {#snippet header({ text })}<b>{text}</b>{/snippet}
        {#snippet cell({ value, selected })}
          {#if selected}*{/if}{takesStatus(value)}
        {/snippet}
      </columns.Content>
    {/if}
    <columns.Content column="spec.cores">
      {#snippet cell({ value })}{takesNumber(value)}{/snippet}
    </columns.Content>
    <columns.Content column="act">
      {#snippet cell({ record })}<button type="button">Stop {record.name}</button>{/snippet}
    </columns.Content>
  </Table>
</DataViews>
