<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  // A renderer of one's own, over a provider: no name private to the package.
  import type {
    DataViewsProvider,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import { resolveDisplayStatus } from "@canonical/dataviews-core/bindings";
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
  // Outside a root nothing else runs the provider. The first page needs no call.
  $effect(() => provider.observe());
</script>

{#if status}<p>{status.status}</p>{/if}
<ul>
  {#each result.current.rows.entries as { id, record } (id)}
    <li>{@render item(record)}</li>
  {/each}
</ul>
