<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object, TName extends FieldNameOf<TFields>"
>
  import type {
    Collection,
    FieldNameOf,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import { onDestroy, type Snippet } from "svelte";
  import type {
    ColumnOptions,
    DataTableCellProps,
  } from "../types/api/columns.js";
  import type { Scoped, ValueAt } from "../types/api/coreAdditions.js";
  import { getDeclared } from "./declared.js";

  let {
    field,
    id = field,
    header,
    cell,
  }: ColumnOptions & {
    /** The types only. */
    collection: Collection<TFields, TRow>;
    field: TName;
    id?: string;
    header?: string | Snippet;
    cell?: Snippet<
      [DataTableCellProps<ValueAt<TRow, TName> | Scoped<TFields, TName>, TRow>]
    >;
  } = $props();

  // svelte-ignore state_referenced_locally
  onDestroy(
    getDeclared().register(id, {
      field,
      get header() {
        return header;
      },
      get cell() {
        return cell;
      },
    }),
  );
</script>
