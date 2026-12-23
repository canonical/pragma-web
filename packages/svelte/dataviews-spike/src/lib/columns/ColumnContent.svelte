<script lang="ts">
  import { onDestroy } from "svelte";
  import { type ColumnContentProps, getRegistry } from "./types.js";

  const props: ColumnContentProps = $props();
  const registry = getRegistry();
  // The list is the component's own, so it never changes.
  // svelte-ignore state_referenced_locally
  if (registry.columns !== props.list) {
    throw new Error(
      "Column content was used in a table that shows another list of columns",
    );
  }
  // As it initialises, so the server's one pass sees it. The props are read
  // as the table draws, so a changed one needs no second registration.
  // svelte-ignore state_referenced_locally
  onDestroy(registry.register(props));
</script>
