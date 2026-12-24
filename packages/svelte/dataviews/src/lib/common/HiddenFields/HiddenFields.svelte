<script lang="ts">
  import type { listHiddenFields } from "@canonical/dataviews-core/bindings";

  const {
    fields,
  }: {
    /** What the form carries beside its controls; none without an address. */
    fields: ReturnType<typeof listHiddenFields> | null;
  } = $props();
</script>

{#each fields ?? [] as field (field.key)}<input type="hidden" name={field.name} value={field.value} />{/each}

<!-- @component
What a GET form submits beside its own controls: one hidden input for each
parameter the address keeps.
-->
