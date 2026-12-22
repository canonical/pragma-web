<script lang="ts">
  import { type Block, blocks } from "../../demo/collection.js";
  import ColumnStub from "../ColumnStub.svelte";

  const takesKind = (kind: Block["kind"]) => kind;
</script>

<ColumnStub collection={blocks} field="kind" header="Kind">
  {#snippet cell({ value, record })}{takesKind(value)} {record.libraries.length}{/snippet}
</ColumnStub>
