<script lang="ts">
  import type {
    ColumnChange,
    ColumnHeading,
    GridInteraction,
    SizingBounds,
    SortControls,
    SortPlace,
  } from "@canonical/dataviews-core/bindings";
  import type { Snippet } from "svelte";
  import type { DataTableHeaderProps } from "../../types/api/columns.js";
  import Icon from "../common/Icon.svelte";
  import Menu from "../common/Menu.svelte";
  import { getRoot } from "../DataViews/context.js";
  import ResizeHandle from "./ResizeHandle.svelte";
  import type { HeadedColumn } from "./types.js";

  let {
    heading,
    content,
    waiting,
    sort,
    place,
    isPrimary,
    refusal,
    interaction,
    width,
    bounds,
    onchange,
  }: {
    heading: ColumnHeading<HeadedColumn>;
    content: Snippet<[DataTableHeaderProps]> | undefined;
    /** Why no column can change now. */
    waiting: string | null;
    sort: SortControls;
    place: SortPlace | undefined;
    /** Whether the ordering starts here, so the heading states it. */
    isPrimary: boolean;
    refusal: string | null;
    interaction: GridInteraction;
    width: number;
    bounds: SizingBounds;
    onchange: (change: ColumnChange) => void;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  const { column, field, sortable, resizable, appliesTo, menu } =
    $derived(heading);
  const { id, header } = $derived(column);
  const cycle = $derived({ kind: "cycle", field, column: id } as const);
  const href = $derived(sortable ? sort.spellHref(cycle) : null);
  const describedBy = $derived(
    [place && `${uid}-sort`, appliesTo && `${uid}-scope`]
      .filter(Boolean)
      .join(" ") || undefined,
  );
  const isButton = $derived(sortable && root.hydrated);
</script>

{#snippet label()}<span class="label"
    >{#if content}{@render content({ columnId: id, text: header })}{:else}{header}{/if}</span
  >{#if place}<Icon
      icon={place.direction === "asc" ? "chevron-up" : "chevron-down"}
    />{#if place.count > 1}<span class="precedence" aria-hidden="true"
        >{place.position}</span
      >{/if}{/if}{/snippet}

<th
  scope="col"
  class="ds data-table-header-cell"
  data-control="heading:{id}"
  aria-labelledby={uid}
  aria-describedby={isButton || href !== null ? undefined : describedBy}
  aria-sort={isPrimary && place
    ? place.direction === "asc"
      ? "ascending"
      : "descending"
    : undefined}
  onfocusout={({ currentTarget, relatedTarget }) => {
    // The window losing focus is not the reader leaving the column.
    if (refusal === null || !document.hasFocus()) return;
    if (!currentTarget.contains(relatedTarget as Node | null)) {
      sort.dismissRefusal();
    }
  }}
>
  {#if isButton}
    <button
      type="button"
      id={uid}
      class="sort"
      aria-describedby={describedBy}
      onclick={({ shiftKey }) =>
        sort.change({ ...cycle, additive: shiftKey })}
      >{@render label()}</button
    >
  {:else if href !== null}
    <a id={uid} {href} class="sort" aria-describedby={describedBy}
      >{@render label()}</a
    >
  {:else}
    <span id={uid}>{@render label()}</span>
  {/if}
  {#if place}
    <span id="{uid}-sort" hidden
      >{root.messages.sortPrecedence({
        direction: place.direction,
        position: place.position,
        total: place.count,
      })}</span
    >
  {/if}
  {#if appliesTo !== null}<span id="{uid}-scope" hidden>{appliesTo}</span>{/if}
  {#if refusal !== null}<span class="sort-reason">{refusal}</span>{/if}
  {#if root.hydrated && menu !== null}
    <Menu
      class="data-table-header-menu"
      icon="menu-contextual"
      label={root.messages.columnOptions(header)}
      {waiting}
      entries={[
        menu.sort.map((item) => ({
          ...item,
          onchoose: () => sort.change(item.change),
        })),
        menu.column.map((item) => ({
          ...item,
          onchoose: () => onchange(item.change),
        })),
      ]}
    />
  {/if}
  {#if resizable}
    {#if root.hydrated && waiting === null}
      <ResizeHandle
        {column}
        {interaction}
        {width}
        {bounds}
        labelledby={uid}
      />
    {:else}
      <span class="handle-slot" aria-hidden="true"></span>
    {/if}
  {/if}
</th>
