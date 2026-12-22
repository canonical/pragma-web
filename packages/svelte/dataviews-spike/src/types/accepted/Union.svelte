<script lang="ts">
  import { type Block, blocks } from "../../demo/collection.js";
  import createColumns from "../../lib/columns/createColumns.js";
  import UnionStub from "../UnionStub.svelte";

  const columns = createColumns({
    collection: blocks,
    columns: [{ field: "kind", header: "Kind" }],
  });
  const takesKind = (kind: Block["kind"]) => kind;
  const takesNumber = (count: number) => count.toFixed(0);
</script>

<UnionStub {columns}>
  {#snippet cell({ field, value })}{#if field === "kind"}{takesKind(value)}{:else if field === "implementations"}{takesNumber(value)}{/if}{/snippet}
</UnionStub>
