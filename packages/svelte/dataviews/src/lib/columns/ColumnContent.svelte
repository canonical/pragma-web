<script lang="ts">
  import { onDestroy } from "svelte";
  import contentContext from "./contentContext.js";
  import type { ColumnContent } from "./types.js";

  const props: ColumnContent & {
    /** The list this content belongs to, which never changes. */
    list: unknown;
  } = $props();

  const [getRegistry, , hasRegistry] = contentContext;
  // svelte-ignore state_referenced_locally
  if (!hasRegistry() || getRegistry().columns !== props.list) {
    throw new Error(
      "Column content must be used inside the table that shows its list of columns",
    );
  }
  // svelte-ignore state_referenced_locally
  // Registered while it initialises, so the header is drawn knowing it and a
  // server's one pass sees it. The table reads the props as it draws, so a
  // changed column or snippet needs no second registration.
  onDestroy(getRegistry().register(props));
</script>

<!-- @component
What one column of a list draws, in place of its value as text and of its
heading's text. It renders no element of its own.
-->
