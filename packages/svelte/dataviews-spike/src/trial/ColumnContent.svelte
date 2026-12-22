<script module lang="ts">
  import type { Snippet } from "svelte";

  export type ContentProps = {
    /** The list it belongs to, given by `createColumns`. */
    list: object;
    column: string;
    // biome-ignore lint/suspicious/noExplicitAny: each column's own types
    cell?: Snippet<[any]> | undefined;
    // biome-ignore lint/suspicious/noExplicitAny: as above
    header?: Snippet<[any]> | undefined;
  };
</script>

<script lang="ts">
  import { onDestroy } from "svelte";
  import { getRegistry, hasRegistry } from "./context.js";

  let { list, column, cell, header }: ContentProps = $props();

  if (!hasRegistry()) {
    throw new Error("Column content must be used inside a DataViewsTable");
  }
  const registry = getRegistry();
  // svelte-ignore state_referenced_locally
  if (registry.columns !== list) {
    throw new Error(
      "Column content was used in a table that shows another list of columns",
    );
  }
  // While it initialises, so the server's one pass sees it. Its getters are
  // read as the table draws, so a changed prop needs no second registration.
  onDestroy(
    registry.register({
      get column() {
        return column;
      },
      get cell() {
        return cell;
      },
      get header() {
        return header;
      },
    }),
  );
</script>
