<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  import type {
    DataViewsProvider,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import { useDataViewsValue } from "../../../lib/scope/index.js";

  const {
    provider,
    label,
    nameRecord,
  }: {
    /** The provider that owns the query, the rows and the selection. */
    provider: DataViewsProvider<TFields, TRow>;
    /** The list's accessible name. */
    label: string;
    /** The text one record is listed as. */
    nameRecord: (record: TRow) => string;
  } = $props();

  // Observes the provider while the list is on the page: the first observer
  // starts the source, and the function returned stops observing.
  $effect(() => provider.observe());

  const result = useDataViewsValue(() => provider.store.result.state);
</script>

<ul aria-label={label}>
  {#each result.current.rows.entries as { id, record } (id)}
    <li>{nameRecord(record)}</li>
  {/each}
</ul>

<!-- @component
The smallest renderer: one list item for each row on the page.
-->
