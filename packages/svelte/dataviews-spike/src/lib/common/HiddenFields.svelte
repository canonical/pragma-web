<script lang="ts">
  import type { listHiddenFields } from "@canonical/dataviews-core/bindings";

  let { fields }: { fields: ReturnType<typeof listHiddenFields> } = $props();
</script>

{#each fields as { key, name, value } (key)}
  <input type="hidden" {name} {value} />
{/each}
