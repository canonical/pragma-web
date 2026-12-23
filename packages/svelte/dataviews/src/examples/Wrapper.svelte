<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object, TValues extends object"
>
  // An application's own table: optional props pass through, undefined too.
  import type {
    DataViewsProvider,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    DataViewsPagination,
    DataViewsTable,
    type DeclaredColumns,
  } from "@canonical/dataviews-svelte";
  import type { Snippet } from "svelte";

  let {
    columns,
    provider,
    id,
    selectable,
    label,
    getRowLabel,
    content,
  }: {
    columns: DeclaredColumns<TRow, TValues>;
    provider?: DataViewsProvider<TFields, TRow>;
    id?: string;
    selectable?: boolean;
    label?: string;
    getRowLabel?: (row: TRow, rowId: string) => string;
    /** Its `<columns.Content>` parts. */
    content?: Snippet;
  } = $props();
</script>

<DataViewsTable
  {columns}
  {provider}
  {id}
  {selectable}
  {getRowLabel}
  label={label ?? "Records"}
  children={content}
/>
<DataViewsPagination {provider} {label} sizes={undefined} />
