<script lang="ts">
  import { blocks } from "../../demo/collection.js";
  import createColumns from "../../lib/columns/createColumns.js";
  import TableStub from "../TableStub.svelte";

  const columns = createColumns({
    collection: blocks,
    columns: [
      { field: "nmae", header: "Name" },
      { field: "kind", header: "Kind" },
    ],
  });
  const right = createColumns({
    collection: blocks,
    columns: [{ field: "kind", header: "Kind" }],
  });
</script>

<TableStub {columns} label="1: the misspelled field above" />
<TableStub columns={right} label="2: a member of another type">
  {#snippet kind({ value })}{value.toFixed(0)}{/snippet}
</TableStub>
<TableStub columns={right} label="3: a member the record has not">
  {#snippet kind({ record })}{record.owner}{/snippet}
</TableStub>
<TableStub columns={right} label="4: a snippet for no field">
  {#snippet kidn({ value })}{value}{/snippet}
</TableStub>
