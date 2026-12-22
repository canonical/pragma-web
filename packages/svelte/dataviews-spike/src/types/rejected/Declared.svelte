<script lang="ts">
  import createColumns from "../../lib/columns/createColumns.js";
  import type { CellOf } from "../../lib/columns/types.js";
  import { blocks } from "../../demo/collection.js";

  const columns = createColumns({
    collection: blocks,
    columns: [
      { field: "kind", header: "5: no annotation", cell: kindCell },
      { field: "name", header: "6: another field's snippet", cell: countCell },
    ],
  });
</script>

{#snippet kindCell({ value })}{value}{/snippet}
{#snippet countCell({ value }: CellOf<typeof blocks, "implementations">)}{value}{/snippet}
{columns.length}
