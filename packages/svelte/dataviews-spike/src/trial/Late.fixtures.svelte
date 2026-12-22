<script lang="ts">
  // Content that waits for something, in Svelte's experimental async mode.
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import type { Machine, machines } from "../types/api/examples/machines.js";
  import { columns } from "./columns.js";
  import DataViews from "./DataViews.svelte";
  import LateContent from "./LateContent.fixtures.svelte";
  import Table from "./Table.svelte";

  type Fields = (typeof machines)["schema"]["fields"];
  let {
    provider,
    words,
  }: { provider: DataViewsProvider<Fields, Machine>; words: Promise<string> } =
    $props();
</script>

<DataViews {provider}>
  <Table {columns} label="Machines">
    <LateContent {words} />
  </Table>
</DataViews>
