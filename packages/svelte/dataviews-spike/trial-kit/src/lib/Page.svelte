<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import { beforeNavigate, goto } from "$app/navigation";
  import { page } from "$app/state";
  import { columns } from "../../../src/trial/columns.js";
  import DataViews from "../../../src/trial/DataViews.svelte";
  import Table from "../../../src/trial/Table.svelte";
  import type {
    Machine,
    machines,
  } from "../../../src/types/api/examples/machines.js";
  import Controls from "./Controls.svelte";

  type Fields = (typeof machines)["schema"]["fields"];
  let {
    provider,
    runs,
  }: { provider: DataViewsProvider<Fields, Machine>; runs: number } = $props();

  // An application that holds the reader on the page, as an unsaved form does.
  beforeNavigate(({ cancel }) => {
    if (document.body.dataset.held) cancel();
  });
</script>

<p id="runs">{runs}</p>
<p id="url">{page.url.search}</p>
<p id="shallow">{page.shallow?.url.search ?? "none"}</p>
<a id="away" href="/">Away</a>
<button
  id="modal"
  type="button"
  onclick={() => goto("/photo/7", { shallow: true, reset: false })}
  >Photo over the list</button
>
<DataViews {provider}>
  <Controls />
  <Table {columns} label="Machines">
    <columns.Content column="act">
      {#snippet cell({ record })}Stop {record.name}{/snippet}
    </columns.Content>
  </Table>
</DataViews>
