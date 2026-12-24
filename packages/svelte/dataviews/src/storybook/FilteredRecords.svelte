<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object, TValues extends object"
>
  import type {
    DataViewsProvider,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import type { ComponentProps } from "svelte";
  import type { DeclaredColumns } from "../lib/columns/index.js";
  import { DataViews } from "../lib/pattern/DataViews/index.js";
  import { DataViewsFilters } from "../lib/pattern/DataViewsFilters/index.js";
  import { DataViewsTable } from "../lib/pattern/DataViewsTable/index.js";
  import type { StoryWords } from "./types.js";

  const {
    create,
    columns,
    tableLabel,
    messages,
    ...filters
  }: StoryWords &
    ComponentProps<typeof DataViewsFilters> & {
      /** Builds the story's provider, once. */
      create: () => DataViewsProvider<TFields, TRow>;
      /** The table's columns; left out, the filters stand alone. */
      columns?: DeclaredColumns<TRow, TValues> | undefined;
      /** The table's accessible name. */
      tableLabel?: string | undefined;
    } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = create();
</script>

<DataViews {provider} {messages}><DataViewsFilters {...filters} />{#if columns !== undefined}<DataViewsTable {provider} {columns} label={tableLabel ?? "Machines"} {messages} />{/if}</DataViews>

<!-- @component
A composed collection: a root, its filters and its table, in its words.
-->
