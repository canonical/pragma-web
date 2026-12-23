<script lang="ts">
  import type {
    GridInteraction,
    SizingBounds,
    SortControls,
  } from "@canonical/dataviews-core/bindings";
  import type { Snippet } from "svelte";
  import type { DataTableHeaderProps } from "../../types/api/columns.js";
  import Icon from "../common/Icon.svelte";
  import Menu, { type MenuEntry } from "../common/Menu.svelte";
  import { getRoot } from "../DataViews/context.js";
  import ResizeHandle from "./ResizeHandle.svelte";
  import type {
    ColumnChange,
    ColumnSetting,
    HeadedColumn,
    SortPlace,
  } from "./types.js";

  let {
    column,
    content,
    changes,
    waiting,
    sort,
    place,
    isPrimary,
    isStated,
    refusal,
    interaction,
    width,
    bounds,
    isLast,
    onchange,
  }: {
    column: HeadedColumn;
    content: Snippet<[DataTableHeaderProps]> | undefined;
    changes: ColumnSetting["changes"];
    /** Why no column can change now. */
    waiting: string | null;
    sort: SortControls;
    place: SortPlace | undefined;
    /** Whether the ordering starts here, so the heading states it. */
    isPrimary: boolean;
    isStated: boolean;
    refusal: string | null;
    interaction: GridInteraction;
    width: number;
    bounds: SizingBounds;
    isLast: boolean;
    onchange: (change: ColumnChange) => void;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  const { id, header } = $derived(column);
  // The field that orders the column, where the source orders by it.
  const field = $derived.by(() => {
    const { sort: declared } = root.provider.capabilities;
    const isSortable =
      column.sortable === true &&
      column.field !== undefined &&
      declared.terms !== 0 &&
      declared.fields.includes(column.field);
    return isSortable ? column.field : undefined;
  });
  const href = $derived(
    field === undefined || root.hydrated
      ? null
      : sort.spellHref({ kind: "cycle", field }),
  );
  /** The types a field applies to, of a collection with several. */
  const scope = $derived.by(() => {
    const { schema, types } = root.provider.collection;
    if (types === null || column.field === undefined) return null;
    const { appliesTo } = schema.findField(column.field) ?? {};
    return appliesTo === undefined
      ? null
      : root.messages.columnAppliesTo({
          types: appliesTo.map((type) =>
            root.names.readOptionLabel(types.field, type),
          ),
        });
  });
  const describedBy = $derived(
    [place && `${uid}-sort`, scope && `${uid}-scope`]
      .filter(Boolean)
      .join(" ") || undefined,
  );
  const isInteractive = $derived(
    field !== undefined && (root.hydrated || href !== null),
  );
  const entries = $derived.by((): readonly (readonly MenuEntry[])[] => {
    const { messages } = root;
    const buildChange = (change: ColumnChange, label: string): MenuEntry => ({
      key: change,
      label,
      disabled: waiting !== null || !changes[change],
      onchoose: () => onchange(change),
    });
    return [
      waiting === null
        ? []
        : [{ key: "waiting", label: waiting, disabled: true }],
      field === undefined
        ? []
        : [
            {
              key: "asc",
              label: messages.sortAscending,
              onchoose: () =>
                sort.change({ kind: "place", field, direction: "asc" }),
            },
            {
              key: "desc",
              label: messages.sortDescending,
              onchoose: () =>
                sort.change({ kind: "place", field, direction: "desc" }),
            },
            ...(isStated
              ? [
                  {
                    key: "remove",
                    label: messages.removeFromSort,
                    onchoose: () => sort.change({ kind: "remove", field }),
                  },
                ]
              : []),
          ],
      [
        ...(column.rowHeader || column.hideable === false
          ? []
          : [buildChange("hide", messages.hideColumn)]),
        buildChange("move-left", messages.moveColumnLeft),
        buildChange("move-right", messages.moveColumnRight),
      ],
    ];
  });
  const offersMenu = $derived(
    field !== undefined ||
      changes.hide ||
      changes["move-left"] ||
      changes["move-right"],
  );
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
  aria-describedby={isInteractive ? undefined : describedBy}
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
  {#if field !== undefined && root.hydrated}
    <button
      type="button"
      id={uid}
      class="sort"
      aria-describedby={describedBy}
      onclick={({ shiftKey }) =>
        sort.change({ kind: "cycle", field, additive: shiftKey })}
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
  {#if scope}<span id="{uid}-scope" hidden>{scope}</span>{/if}
  {#if refusal !== null}<span class="sort-reason">{refusal}</span>{/if}
  {#if root.hydrated && offersMenu}
    <Menu
      class="data-table-header-menu"
      icon="menu-contextual"
      label={root.messages.columnOptions(header)}
      {entries}
    />
  {/if}
  {#if column.resizable && !isLast}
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
