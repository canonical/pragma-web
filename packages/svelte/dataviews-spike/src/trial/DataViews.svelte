<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  import type {
    DataViewsProvider,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    createFilterInputs,
    readProviderHost,
  } from "@canonical/dataviews-core/bindings";
  import { type Snippet, untrack } from "svelte";
  import { setScope, type WideProvider } from "./context.js";
  import createScope from "./createScope.js";

  let {
    provider,
    children,
  }: { provider: DataViewsProvider<TFields, TRow>; children: Snippet } =
    $props();

  const widest = $derived(provider as unknown as WideProvider);
  const inputs = $derived(
    createFilterInputs({ host: readProviderHost(widest) }),
  );
  setScope(
    createScope(
      () => widest,
      () => inputs.handles,
    ),
  );

  // Runs the provider's ports while the root is mounted; only a replaced
  // provider starts it again.
  $effect(() => {
    const { observe } = widest;
    return untrack(observe);
  });
  // Keeps the filter records in step with the query while mounted.
  $effect(() => {
    const { observe } = inputs;
    return untrack(observe);
  });
</script>

{@render children()}
