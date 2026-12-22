<script lang="ts" generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object">
  import type { SchemaFieldDefinition } from "@canonical/dataviews-core";
  import type { CellSnippets, DeclaredColumns } from "../lib/columns/types.js";

  let {
    columns,
  }: { columns: DeclaredColumns<TFields, TRow>; label: string } & CellSnippets<
    TFields,
    TRow
  > = $props();
</script>

{columns.length}
