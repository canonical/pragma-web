<script lang="ts">
  import type { SortTerm } from "@canonical/dataviews-core";
  import Icon from "../common/Icon.svelte";
  import { getDataViewsRoot } from "../DataViews/context.js";

  let {
    id,
    header,
    sortable,
    position,
    ordering,
    destination,
    onsort,
  }: {
    id: string;
    header: string;
    sortable: boolean;
    /** The column's place in the ordering, -1 when it is not in it. */
    position: number;
    ordering: readonly SortTerm[];
    destination: string | null;
    onsort: (additive: boolean) => void;
  } = $props();

  const root = getDataViewsRoot("DataViewsTable");
  const term = $derived(
    ordering.at(position === -1 ? ordering.length : position),
  );
  const describedBy = $derived(term === undefined ? undefined : `${id}-sort`);
</script>

{#snippet label()}<span class="label">{header}</span
  >{#if term}<Icon
      icon={term.direction === "asc" ? "chevron-up" : "chevron-down"}
    />{#if ordering.length > 1}<span class="precedence" aria-hidden="true"
        >{position + 1}</span
      >{/if}{/if}{/snippet}

<th
  scope="col"
  class="ds data-table-header-cell"
  aria-labelledby={id}
  aria-sort={term && position === 0
    ? term.direction === "asc"
      ? "ascending"
      : "descending"
    : undefined}
>
  {#if sortable && root.hydrated}
    <button
      type="button"
      {id}
      class="sort"
      aria-describedby={describedBy}
      onclick={(event) => onsort(event.shiftKey)}>{@render label()}</button
    >
  {:else if sortable && destination !== null}
    <a {id} class="sort" href={`?${destination}`} aria-describedby={describedBy}
      >{@render label()}</a
    >
  {:else}
    <span {id} class="label">{header}</span>
  {/if}
  {#if term}
    <span id={describedBy} hidden
      >{root.messages.sortPrecedence({
        direction: term.direction,
        position: position + 1,
        total: ordering.length,
      })}</span
    >
  {/if}
</th>
