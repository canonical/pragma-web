<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  // A renderer of one's own, over a provider: no name private to the package.
  import type {
    DataViewsProvider,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    createRowScopes,
    resolveDisplayStatus,
  } from "@canonical/dataviews-core/bindings";
  import { useDataViewsValue } from "@canonical/dataviews-svelte";
  import type { Snippet } from "svelte";

  let {
    provider,
    item,
  }: {
    provider: DataViewsProvider<TFields, TRow>;
    item: Snippet<[TRow]>;
  } = $props();

  const query = useDataViewsValue(() => provider.store.query.state);
  const answer = useDataViewsValue(() => provider.store.answer.state);
  const status = $derived(resolveDisplayStatus(query.current, answer.current));
  // Fine-grained rows, for a renderer that needs them.
  const scopes = $derived(
    createRowScopes<TRow>({
      answer: provider.store.answer.state,
      visit: provider.store.visit.state,
      fields: [],
    }),
  );
  // A standalone renderer runs its provider while it is mounted.
  $effect(() => provider.observe());
  // Publishes the rows into their channels while mounted.
  $effect(() => scopes.observe());
</script>

{#if status}<p>{status.status}</p>{/if}
<ul>
  {#each answer.current.rows.entries as { id, record } (id)}
    <li>{@render item(record)}</li>
  {/each}
</ul>
