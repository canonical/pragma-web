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
  const result = useDataViewsValue(() => provider.store.result.state);
  const status = $derived(resolveDisplayStatus(query.current, result.current));
  // Fine-grained rows, for a renderer that needs them.
  const scopes = $derived(
    createRowScopes<TRow>({
      result: provider.store.result.state,
      selection: provider.store.selection.state,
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
  {#each result.current.rows.entries as { id, record } (id)}
    <li>{@render item(record)}</li>
  {/each}
</ul>
