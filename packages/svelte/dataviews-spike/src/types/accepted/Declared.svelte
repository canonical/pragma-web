<script lang="ts">
  import createColumns from "../../lib/columns/createColumns.js";
  import type { CellOf } from "../../lib/columns/types.js";
  import { blocks } from "../../demo/collection.js";

  // A snippet declared in the markup and named in a script needs its type written.
  const columns = createColumns({
    collection: blocks,
    columns: [{ field: "kind", header: "Kind", cell: kindCell }],
  });
</script>

{#snippet kindCell({ value, record }: CellOf<typeof blocks, "kind">)}{value} {record.libraries.length}{/snippet}

{columns.length}
