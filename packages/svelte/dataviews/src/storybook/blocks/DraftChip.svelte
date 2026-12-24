<script lang="ts">
  import type { Snippet } from "svelte";
  import { QueryChip } from "../../lib/component/QueryChip/index.js";

  const {
    id,
    field,
    children,
  }: {
    id: string;
    /** The field chosen so far, which names the chip. */
    field: string;
    /** The segments before the entry. */
    children?: Snippet | undefined;
  } = $props();

  let value = $state("");
</script>

<QueryChip {id} label={field}>{@render children?.()}<QueryChip.Entry bind:value label="Operator and value for {field}" placeholder="is, is not, contains…" /></QueryChip>

<!-- @component
A chip whose entry holds what is typed.
-->
