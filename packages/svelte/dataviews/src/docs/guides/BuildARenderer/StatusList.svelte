<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  import type {
    DataViewsLabels,
    DataViewsMessages,
    DataViewsProvider,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    listDisplayEntries,
    resolveDisplayStatus,
    resolveLabels,
    resolveMessages,
  } from "@canonical/dataviews-core/bindings";
  import { useDataViewsValue } from "../../../lib/scope/index.js";
  import ListStatus from "./ListStatus.svelte";

  const {
    provider,
    label,
    nameRecord,
    messages,
    labels,
  }: {
    provider: DataViewsProvider<TFields, TRow>;
    label: string;
    nameRecord: (record: TRow) => string;
    /** The words the list says, over English. */
    messages?: Partial<DataViewsMessages> | undefined;
    /** The names of the collection's data, over the collection's own. */
    labels?: DataViewsLabels<TFields> | undefined;
  } = $props();

  // Observes the provider while the list is on the page.
  $effect(() => provider.observe());

  const query = useDataViewsValue(() => provider.store.query.state);
  const result = useDataViewsValue(() => provider.store.result.state);

  // English, with the application's messages over it.
  const words = $derived(resolveMessages(messages));
  // The collection's names, with the application's labels over them.
  const { noun } = $derived(resolveLabels(provider.collection, labels));

  // Null while the rows speak for themselves.
  const status = $derived(resolveDisplayStatus(query.current, result.current));
  // The rows the status keeps in view.
  const kept = $derived(
    new Set(
      listDisplayEntries({
        rowIds: result.current.rows.ids,
        status,
      }).flatMap((entry) => (entry.kind === "record" ? [entry.rowId] : [])),
    ),
  );
  const rows = $derived(
    result.current.rows.entries.filter(({ id }) => kept.has(id)),
  );
</script>

<section aria-label={label} aria-busy={result.current.pendingRequestId !== null}>
  {#if status}<ListStatus {status} messages={words} {noun} />{/if}
  <ul>
    {#each rows as { id, record } (id)}
      <li>{nameRecord(record)}</li>
    {/each}
  </ul>
</section>

<!-- @component
The first list, with the core's status: loading, failed, empty, no match, and
the failures that keep earlier rows in view. The core decides the status and
which rows stay under it, and the list draws that answer.
-->
