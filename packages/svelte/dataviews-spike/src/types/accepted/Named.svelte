<script lang="ts">
  import { type Block, blocks } from "../../demo/collection.js";
  import createColumns from "../../lib/columns/createColumns.js";
  import TableStub from "../TableStub.svelte";

  const columns = createColumns({
    collection: blocks,
    columns: [
      { field: "name", header: "Name" },
      { field: "kind", header: "Kind" },
    ],
  });
  const takesKind = (kind: Block["kind"]) => kind;
  const takesNumber = (count: number) => count.toFixed(0);
</script>

<!-- No annotation: value and record come from the collection behind `columns`. -->
<TableStub {columns} label="Blocks">
  {#snippet kind({ value, record })}{takesKind(value)} {record.libraries.length}{/snippet}
  {#snippet implementations({ value })}{takesNumber(value)}{/snippet}
</TableStub>
