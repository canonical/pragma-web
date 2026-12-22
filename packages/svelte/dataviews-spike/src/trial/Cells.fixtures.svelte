<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import type { Machine, machines } from "../types/api/examples/machines.js";
  import ColumnContent from "./ColumnContent.svelte";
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
    <ColumnContent {columns} column="label">
      {#snippet cell({ value })}<i>{value.trim()}</i>{/snippet}
    </ColumnContent>
    {#if drawn}
      <ColumnContent {columns} column="status">
        {#snippet header({ text })}<b>{text}</b>{/snippet}
        {#snippet cell({ value, selected })}
          {#if selected}*{/if}{takesStatus(value)}
        {/snippet}
      </ColumnContent>
    {/if}
    <ColumnContent {columns} column="spec.cores">
      {#snippet cell({ value })}{takesNumber(value)}{/snippet}
    </ColumnContent>
    <ColumnContent {columns} column="act">
      {#snippet cell({ record })}<button type="button">Stop {record.name}</button>{/snippet}
    </ColumnContent>
  </Table>
</DataViews>
