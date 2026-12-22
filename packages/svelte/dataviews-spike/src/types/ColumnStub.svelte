<script lang="ts" generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object, TName extends FieldNameOf<TFields>">
  import type {
    Collection,
    FieldNameOf,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import type { Snippet } from "svelte";
  import type { CellProps, ValueAt } from "../lib/columns/types.js";

  let {
    field,
  }: {
    collection: Collection<TFields, TRow>;
    field: TName;
    header: string;
    cell?: Snippet<[CellProps<ValueAt<TRow, TName>, TRow>]>;
  } = $props();
</script>

{field}
