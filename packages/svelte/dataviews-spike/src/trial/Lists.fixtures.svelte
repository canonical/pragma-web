<script lang="ts">
  // One list in two tables, a list made by the component, and one from a prop.
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import { type Machine, machines } from "../types/api/examples/machines.js";
  import { columns as shared } from "./columns.js";
  import createColumns from "./createColumns.js";
  import DataViews from "./DataViews.svelte";
  import Table from "./Table.svelte";

  type Fields = (typeof machines)["schema"]["fields"];
  const declareOwn = (header: string) =>
    createColumns({
      collection: machines,
      columns: [{ field: "name" }, { field: "status", header }],
    });

  let {
    provider,
    given = declareOwn("Given"),
  }: {
    provider: DataViewsProvider<Fields, Machine>;
    given?: ReturnType<typeof declareOwn>;
  } = $props();

  const own = declareOwn("Own");
</script>

{#snippet act({ record }: { record: Machine })}{record.name}{/snippet}

<DataViews {provider}>
  <Table columns={shared} label="First">
    <shared.Content column="status">
      {#snippet cell({ value })}first {value}{/snippet}
    </shared.Content>
    <shared.Content column="act" cell={act} />
  </Table>
  <Table columns={shared} label="Second">
    <shared.Content column="status">
      {#snippet cell({ value })}second {value}{/snippet}
    </shared.Content>
    <shared.Content column="act">
      {#snippet cell({ record })}
        <Table columns={shared} label="Inner {record.id}">
          <shared.Content column="act" cell={act} />
        </Table>
      {/snippet}
    </shared.Content>
  </Table>
  <Table columns={own} label="Own">
    <own.Content column="status">
      {#snippet cell({ value })}own {value}{/snippet}
    </own.Content>
  </Table>
  <Table columns={given} label="Given">
    <given.Content column="status">
      {#snippet header({ text })}<b>{text}</b>{/snippet}
    </given.Content>
  </Table>
</DataViews>
