<script lang="ts">
  import type { ColumnChange } from "@canonical/dataviews-core/bindings";
  import {
    DropdownMenu,
    type DropdownMenuEntry,
    type DropdownMenuItem,
  } from "../../common/DropdownMenu/index.js";
  import settingsMenuContext from "./settingsMenuContext.js";
  import type { DataTableSettingsMenuProps } from "./types.js";
  import "@canonical/styles-dataviews/subcomponent/DataTableSettingsMenu/styles.css";

  const { class: className, ...rest }: DataTableSettingsMenuProps = $props();

  const [readMenu, , hasMenu] = settingsMenuContext;
  if (!hasMenu()) {
    throw new Error(
      "DataTableSettingsMenu must be given to a DataViewsTable as its settings",
    );
  }
  const { scope, arrangement, readHeader } = $derived(readMenu());
  const { settings, resettable, waiting, linked } = $derived(arrangement.state);

  /**
   * What stands in an item's words for a heading that is drawn, so the words
   * place it: a character from Unicode's private use area, which no message's
   * own words contain.
   */
  const MARK = "\uE000";

  /** What one item does and says, beside what the menu lists of it. */
  type Listed = {
    readonly entry: DropdownMenuItem;
    readonly run: () => void;
    /** The column whose heading the words are written around, if any. */
    readonly column: { readonly id: string; readonly header: string } | null;
    readonly write: (heading: string) => string;
  };

  /** Where an item leads before scripts run, where it leads anywhere. */
  const lead = (
    disabled: boolean,
    change:
      | { readonly column: string; readonly change: ColumnChange }
      | "reset",
  ): { readonly href?: string } => {
    // Read only before scripts run: after, every item acts in place.
    if (disabled || scope.scripted) return {};
    const href = arrangement.machine.spellHref(change);
    return href === null ? {} : { href };
  };

  // Why nothing can change yet stands first, then each column's changes
  // with a line after them, and the reset last.
  const menu = $derived.by(() => {
    const listed = new Map<string, Listed>();
    const list = (item: Listed): DropdownMenuItem => {
      listed.set(item.entry.key, item);
      return item.entry;
    };
    const stuck = waiting !== null || !resettable;
    const items: DropdownMenuEntry[] = [
      ...(waiting === null
        ? []
        : [
            { key: "reason", label: waiting, disabled: true },
            { type: "separator" as const, key: "separator:reason" },
          ]),
      ...settings.flatMap(({ column, items: changes }) => [
        ...changes.map(({ id, write, disabled, change }) =>
          list({
            entry: {
              key: id,
              label: write(column.header),
              disabled,
              ...lead(disabled, { column: column.id, change }),
            },
            run: () => arrangement.machine.change(column.id, change),
            column,
            write,
          }),
        ),
        { type: "separator" as const, key: `separator:${column.id}` },
      ]),
      list({
        entry: {
          key: "reset",
          label: scope.messages.resetTableSettings,
          disabled: stuck,
          ...lead(stuck, "reset"),
        },
        run: () => arrangement.machine.reset(),
        column: null,
        write: () => scope.messages.resetTableSettings,
      }),
    ];
    return { items, listed };
  });
</script>

<!-- With no address before scripts run, no item leads anywhere: the button is drawn disabled, keeping its name and its place. -->
<DropdownMenu {...rest} icon="settings" class={["ds data-table-settings-menu", className]} aria-label={scope.messages.tableSettings} disabled={!scope.scripted && !linked} items={menu.items} onselect={({ key }) => menu.listed.get(key)?.run()}>
  {#snippet content(entry)}{@const item = menu.listed.get(entry.key)}{@const header = item?.column == null ? undefined : readHeader(item.column.id)}{#if item?.column != null && header !== undefined && item.write(MARK).includes(MARK)}{#each item.write(MARK).split(MARK) as piece, at (at)}{#if at > 0}{@render header({ columnId: item.column.id, text: item.column.header })}{/if}{piece}{/each}{:else}{entry.label}{/if}{/snippet}
</DropdownMenu>

<!-- @component
Almost all configurable aspects of the table are available through the table
settings menu. This menu provides a centralized interface accessed through a
settings wheel (gear) icon button in the table header for column reordering,
column pinning, column visibility, and resetting user customizations. It also
links to a keyboard shortcuts reference modal.

It is given to a table with an `id`, in its `settings` snippet, and covers
visibility, place and the reset, with no pinning and no list of shortcuts.
Before scripts run each item is a link to the arrangement it leads to, where
an address can spell one. Its props are its button's own attributes.

`import { DataTableSettingsMenu } from "@canonical/dataviews-svelte";`

@throws Outside a table's settings cell.

@implements ds:apps.subcomponent.data_table-settings_menu

@experimental Pre-release: the whole surface is still settling, and this
name may change or move.
-->
