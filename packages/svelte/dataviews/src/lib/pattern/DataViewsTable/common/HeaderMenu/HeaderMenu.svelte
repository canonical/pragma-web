<script lang="ts">
  import type {
    ColumnChange,
    ColumnHeading,
    SortChange,
  } from "@canonical/dataviews-core/bindings";
  import type { Snippet } from "svelte";
  import type { DataTableHeaderProps } from "../../../../columns/index.js";
  import {
    DropdownMenu,
    type DropdownMenuEntry,
    type DropdownMenuItem,
  } from "../../../../common/DropdownMenu/index.js";
  import tableContext from "../tableContext.js";

  const {
    columnId,
    header,
    content,
    menu,
    columnsReason,
    onsort,
    onchangecolumn,
  }: {
    columnId: string;
    /** The column's heading, which names the menu and its button. */
    header: string;
    /** What draws the heading in place of its text, which the button's name then holds. */
    content?: Snippet<[DataTableHeaderProps]> | undefined;
    /** The ordering's items, then the column's own. */
    menu: NonNullable<ColumnHeading["menu"]>;
    /** Why nothing about the column can change yet, or null. */
    columnsReason: string | null;
    onsort: (change: SortChange) => void;
    onchangecolumn: (change: ColumnChange) => void;
  } = $props();

  const labelId = $props.id();
  const { scope } = tableContext[0]();
  const name = $derived(scope.messages.columnOptions(header));
  /**
   * What stands in the message for a heading that is drawn, so the message
   * places it: a character from Unicode's private use area, which no
   * message's own words contain.
   */
  const mark = "\uE000";
  // The message's words on each side of the heading; one piece alone where
  // the message did not place it.
  const pieces = $derived(scope.messages.columnOptions(mark).split(mark));

  /** One of the core's items as the menu lists it. */
  const list = ({
    id,
    label,
    disabled,
  }: DropdownMenuItem & { id: string }) => ({
    key: id,
    label,
    disabled,
  });
  // Why nothing can change yet, then the core's items, its sort apart from
  // the rest.
  const items = $derived<DropdownMenuEntry[]>([
    ...(columnsReason === null
      ? []
      : [
          { key: "reason", label: columnsReason, disabled: true },
          { type: "separator" as const, key: "separator:reason" },
        ]),
    ...menu.sort.map((item) => list({ ...item, key: item.id })),
    ...(menu.sort.length === 0
      ? []
      : [{ type: "separator" as const, key: "separator" }]),
    ...menu.column.map((item) => list({ ...item, key: item.id })),
  ]);

  const choose = ({ key }: DropdownMenuItem): void => {
    const sort = menu.sort.find(({ id }) => id === key);
    if (sort !== undefined) onsort(sort.change);
    const column = menu.column.find(({ id }) => id === key);
    if (column !== undefined) onchangecolumn(column.change);
  };
</script>

<span id={labelId} hidden>{#if content && pieces.length > 1}{#each pieces as piece, at (at)}{#if at > 0}{@render content({ columnId, text: header })}{/if}{piece}{/each}{:else}{name}{/if}</span><DropdownMenu icon="menu-contextual" class="ds data-table-header-menu" aria-labelledby={labelId} label={name} {items} onselect={choose} />

<!-- @component
One column's header menu: its sort, visibility and place, from an icon button
named for the column. Choosing an item closes the menu and returns focus to
its button.

@implements ds:apps.subcomponent.data_table-header_menu
-->
