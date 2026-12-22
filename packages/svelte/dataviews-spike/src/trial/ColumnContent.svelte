<script
  lang="ts"
  generics="TRow extends object, TValues extends object, TId extends keyof TValues & string"
>
  import { onDestroy } from "svelte";
  import type { DataTableColumnContentProps } from "../types/api/columns.js";
  import { getRegistry } from "./context.js";

  let {
    columns,
    column,
    cell,
    header,
  }: DataTableColumnContentProps<TRow, TValues, TId> = $props();

  const registry = getRegistry();
  // svelte-ignore state_referenced_locally
  if (registry.columns !== columns) {
    throw new Error("ColumnContent was passed columns its table does not show");
  }
  // While it initialises, so the server's one pass sees it.
  // svelte-ignore state_referenced_locally
  onDestroy(
    registry.register(column, {
      get cell() {
        return cell;
      },
      get header() {
        return header;
      },
    }),
  );
</script>
