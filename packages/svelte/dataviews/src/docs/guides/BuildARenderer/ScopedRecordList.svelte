<script lang="ts" module>
  /** The row scopes observe no single field: each item reads its whole record. */
  const NO_FIELDS: readonly string[] = [];
</script>

<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  import type {
    FieldNameOf,
    SchemaFieldDefinition,
    SortDirection,
  } from "@canonical/dataviews-core";
  import {
    createRowScopes,
    listDisplayEntries,
    resolveDisplayStatus,
    resolveLabels,
    resolveMessages,
  } from "@canonical/dataviews-core/bindings";
  import type { SvelteHTMLElements } from "svelte/elements";
  import { useDataViewsValue } from "../../../lib/scope/index.js";
  import ListStatus from "./ListStatus.svelte";
  import RecordItem from "./RecordItem.svelte";
  import type { RecordListProps, RecordListScope } from "./types.js";
  import useIsScripted from "./useIsScripted.svelte.js";

  type OwnProps = RecordListProps<TRow> & {
    /** The provider, or the root's scope, that the list reads and commands. */
    scope: RecordListScope<TFields, TRow>;
  };

  const {
    scope,
    label,
    nameRecord,
    selectable = false,
    sortBy,
    messages,
    labels,
    class: className,
    ...rest
  }: OwnProps &
    Omit<SvelteHTMLElements["section"], keyof OwnProps | "children"> = $props();

  const isScripted = useIsScripted();
  const words = $derived(resolveMessages(messages));
  // The collection's names, with the application's labels over them.
  const { noun } = $derived(
    resolveLabels<readonly SchemaFieldDefinition[]>(scope.collection, labels),
  );

  const { store } = $derived(scope);
  // Channels of its own for each row. Making them subscribes to nothing.
  const scopes = $derived(
    createRowScopes({
      result: store.result.state,
      selection: store.selection.state,
      fields: NO_FIELDS,
    }),
  );
  // Keeps the row channels up to date while the list is on the page. Another
  // store brings other scopes, and starts it again.
  $effect(() => scopes.observe());

  const query = useDataViewsValue(() => store.query.state);
  const result = useDataViewsValue(() => store.result.state);
  const ids = useDataViewsValue(() => scopes.ids);
  const status = $derived(resolveDisplayStatus(query.current, result.current));
  const entries = $derived(listDisplayEntries({ rowIds: ids.current, status }));

  // Offers only what the source declares it can sort by.
  const sortable = $derived(
    scope.capabilities.sort.fields.find((field) => field === sortBy?.field),
  );
  const applied = $derived(
    query.current.slice.sort.find(({ field }) => field === sortable)?.direction,
  );
  // Why the last sort changed nothing, in the source's words.
  let refused = $state<readonly string[]>([]);
  const sort = (
    field: FieldNameOf<TFields>,
    direction: SortDirection,
  ): void => {
    refused = store.query
      .setSort([{ field, direction }])
      .map(({ reason }) => reason);
  };
</script>

<section
  {...rest}
  class={["ds record-list", className]}
  aria-label={label}
  aria-busy={result.current.pendingRequestId !== null}
>
  {#if isScripted.current && sortBy && sortable !== undefined}
    <fieldset>
      <legend>{sortBy.label}</legend>
      <button
        type="button"
        aria-pressed={applied === "asc"}
        onclick={() => sort(sortable, "asc")}
      >
        {words.sortAscending}
      </button>
      <button
        type="button"
        aria-pressed={applied === "desc"}
        onclick={() => sort(sortable, "desc")}
      >
        {words.sortDescending}
      </button>
      <p role="status">{refused.length > 0 ? words.sortRefused(refused) : ""}</p>
    </fieldset>
  {/if}
  {#if status}<ListStatus {status} messages={words} {noun} />{/if}
  <ul>
    {#each entries as entry (entry.id)}
      {#if entry.kind === "record"}
        <RecordItem
          channels={scopes.readRow(entry.rowId)}
          selection={store.selection}
          {nameRecord}
          selectable={selectable && isScripted.current}
          messages={words}
        />
      {/if}
    {/each}
  </ul>
</section>

<!-- @component
The list over a scope it is handed: the status, a checkbox for each record,
and a sort the source can run. It does not observe the provider. Whoever hands
it the scope does: the standalone list, or the `DataViews` root.

@implements ds:apps.subcomponent.record_list
-->
