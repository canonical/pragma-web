<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  import type {
    DataViewsProvider,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
  import ScopedRecordList from "./ScopedRecordList.svelte";
  import type { RecordListProps } from "./types.js";

  const {
    provider,
    ...props
  }: RecordListProps<TRow> & {
    /** The provider that owns the query, the rows and the selection. */
    provider: DataViewsProvider<TFields, TRow>;
  } = $props();

  const scope = $derived.by(() => {
    if (!isDataViewsProvider(provider)) {
      throw new Error(
        "RecordList requires a provider created by createDataViewsProvider",
      );
    }
    return provider;
  });

  // Observes the provider while the list is on the page.
  $effect(() => scope.observe());
</script>

<ScopedRecordList {...props} {scope} />

<!-- @component
The standalone list: it takes its provider, observes it while it is on the
page, and never reads a `DataViews` root.
-->
