<script lang="ts">
  import { blocks } from "../../demo/collection.js";
  import ColumnStub from "../ColumnStub.svelte";
</script>

<ColumnStub collection={blocks} field="kind" header="7: a member of another type">
  {#snippet cell({ value })}{value.toFixed(0)}{/snippet}
</ColumnStub>
