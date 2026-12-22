<script lang="ts" generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object">
  import type {
    FieldNameOf,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import type { Snippet } from "svelte";
  import type {
    CellProps,
    DeclaredColumns,
    ValueAt,
  } from "../lib/columns/types.js";

  type AnyCell = {
    [TName in FieldNameOf<TFields>]: CellProps<ValueAt<TRow, TName>, TRow> & {
      readonly field: TName;
    };
  }[FieldNameOf<TFields>];

  let {
    columns,
  }: { columns: DeclaredColumns<TFields, TRow>; cell?: Snippet<[AnyCell]> } =
    $props();
</script>

{columns.length}
