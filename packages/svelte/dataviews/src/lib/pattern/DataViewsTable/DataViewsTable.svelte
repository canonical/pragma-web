<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object, TValues extends object"
>
  import type {
    DisplayStatus,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    areDisplayStatusesEqual,
    areListsEqual,
    assertColumnsOver,
    assertInvariant,
    createColumnControls,
    createMemoryPresentation,
    createRowScopes,
    createSortControls,
    type DisplayEntry,
    listDisplayEntries,
    type ResolvedLabels,
    readSizingBounds,
    resolveDisplayStatus,
    resolveTableGeometry,
  } from "@canonical/dataviews-core/bindings";
  import { watchTabStops } from "@canonical/dataviews-core/focus";
  import { untrack } from "svelte";
  import { SvelteMap, SvelteSet } from "svelte/reactivity";
  import contentContext from "../../columns/contentContext.js";
  import type { ColumnContent, DataTableColumn } from "../../columns/types.js";
  import { Announcer } from "../../common/Announcer/index.js";
  import { useFocusHandoff, useFocusRequest } from "../../focus/index.js";
  import { readChannel, useMachine } from "../../reactivity/index.js";
  import usePartScope from "../../scope/usePartScope.svelte.js";
  import readVirtualized from "../../virtualization/readVirtualized.js";
  import type { EntryPlacement } from "../../virtualization/types.js";
  import { HeaderCell } from "./common/HeaderCell/index.js";
  import observeResize from "./common/observeResize.js";
  import { Row } from "./common/Row/index.js";
  import { SelectAllCell } from "./common/SelectAllCell/index.js";
  import { SettingsCell } from "./common/SettingsCell/index.js";
  import { StatusRow } from "./common/StatusRow/index.js";
  import tableContext from "./common/tableContext.js";
  import type { HeadedColumn, RowLabeller } from "./common/types.js";
  import type { DataViewsTableProps } from "./types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/renderers/DataTable/styles.css";

  const {
    columns,
    label,
    id,
    selectable = false,
    getRowLabel,
    virtualization,
    status: statusContent,
    children,
    settings,
    tableProps,
    provider,
    messages,
    labels,
    class: className,
    ...rest
  }: DataViewsTableProps<TFields, TRow, TValues> = $props();

  const scope = usePartScope("DataViewsTable", () => ({
    provider,
    messages,
    labels,
  }));

  /** Each column headed, by its own header or its field's label. */
  const headColumns = (
    list: readonly DataTableColumn[],
    names: ResolvedLabels,
  ): readonly HeadedColumn[] =>
    list.map((column) =>
      column.header === undefined
        ? { ...column, header: names.readFieldLabel(column.field ?? column.id) }
        : // Narrowed by the test above, which a spread would lose.
          (column as HeadedColumn),
    );

  const declared = $derived.by(() => {
    if (settings !== undefined && (id === undefined || id === "")) {
      throw new Error(
        "DataViewsTable takes an id with settings: its settings are kept under it",
      );
    }
    assertColumnsOver(columns, scope.provider.collection, "DataViewsTable");
    return headColumns(columns, scope.names);
  });

  // What the application draws in place of a value or a heading. A set that
  // Svelte follows: as a content leaves, the list read is the one without it.
  const contents = new SvelteSet<ColumnContent>();
  contentContext[1]({
    get columns() {
      return columns;
    },
    register(content) {
      contents.add(content);
      return () => {
        contents.delete(content);
      };
    },
  });
  /** Of two contents for one column, the one that started last. */
  const readContent = (columnId: string): ColumnContent | undefined =>
    [...contents].findLast((content) => content.column === columnId);
  tableContext[1]({ scope, readContent });

  // Built once for the mount, and read only while the table has no id.
  const preferences = createMemoryPresentation();
  // The columns as the machine arranges them: which show and in what order,
  // their headings, menus and widths.
  const arrangement = useMachine(
    createColumnControls<string, HeadedColumn>,
    scope,
    () => ({
      table: id,
      columns: declared,
      preferences,
      sayHeading: (column: HeadedColumn, write: (heading: string) => string) =>
        write(column.header),
    }),
  );
  const { shown, headings, waiting, geometry } = $derived(arrangement.state);
  // The header row's sort, over the columns as they are arranged now.
  const sort = useMachine(createSortControls, scope, () => ({
    columns: arrangement.machine.state,
  }));
  const { places, primary, refusal, linked } = $derived(sort.state);

  let tableRef = $state<HTMLTableElement>();
  let headerRowRef = $state<HTMLTableRowElement>();
  // The header row takes the focus that a hidden column's controls leave.
  useFocusRequest(() => headerRowRef, arrangement, { onlyIfLost: true });
  useFocusHandoff(
    () => tableRef,
    () => scope.scripted,
  );

  /** A column with no field has no value: the application draws its cell. */
  const drawn = $derived.by(() => {
    for (const column of shown) {
      if (column.field === undefined && !readContent(column.id)?.cell) {
        throw new Error(
          `DataViewsTable draws the column "${column.id}", which shows no field, and found no cell for it: give it one with the list's own Content`,
        );
      }
    }
    return shown;
  });

  // The fields the cells observe, at one reference while they are the same:
  // a new arrangement of the same columns costs no row its channels.
  let heldFields: readonly string[] = [];
  const fields = $derived.by(() => {
    const next = shown.map((column) => column.field ?? column.id);
    if (!areListsEqual(heldFields, next, Object.is)) heldFields = next;
    return heldFields;
  });
  const { store } = $derived(scope.provider);
  const scopes = $derived(
    createRowScopes<object>({
      result: store.result.state,
      selection: store.selection.state,
      fields,
    }),
  );
  // Publishes the rows and the selection into each row's channels while the
  // table is mounted. Only another provider, or other fields, start it again.
  // The row scopes do not count their observers, so the table observes them,
  // once.
  $effect(() => {
    const { observe } = scopes;
    return untrack(observe);
  });

  const result = $derived(readChannel(store.result.state));
  // The core's answer, at one reference while it says the same, so the
  // entries are listed again only when a row's identity or the status moves.
  let heldStatus: DisplayStatus | null = null;
  const status = $derived.by(() => {
    const next = resolveDisplayStatus(readChannel(store.query.state), result);
    if (!areDisplayStatusesEqual(heldStatus, next)) heldStatus = next;
    return heldStatus;
  });
  // The core decides what the body shows: the status row first, then the
  // rows where the status keeps them.
  const entries = $derived(
    listDisplayEntries({ rowIds: readChannel(scopes.ids), status }),
  );
  // Busy while a request is in flight, and only then.
  const busy = $derived(result.pendingRequestId !== null);

  // The body that mounts only the rows near the viewport, where the
  // application handed one over: the table loads none of it by itself.
  const virtualized = $derived(
    virtualization === undefined ? undefined : readVirtualized(virtualization),
  );

  /** The space inside the table's border; null before it is measured. */
  let available = $state<number | null>(null);
  /** The measured width of each cell beside the columns. */
  const reservations = new SvelteMap<Element, number>();
  const reserved = $derived(
    [...reservations.values()].reduce((total, width) => total + width, 0),
  );
  const layout = $derived(readChannel(geometry.layout));
  const solved = $derived(
    resolveTableGeometry({
      columns: shown.map((column) => column.id),
      layout,
      interaction: readChannel(geometry.interaction.state),
      available,
      reserved,
    }),
  );

  /** Measure the table, whose content width the columns share. */
  const measureTable = (table: HTMLTableElement) => {
    // Inside the border, which is no room for a column. The observer's first
    // report, which follows at once, is the exact content width.
    available = table.clientWidth;
    return observeResize(table, (entry) => {
      available = entry.contentRect.width;
    });
  };
  /**
   * Measure a cell beside the columns, whose track is the stylesheet's: as
   * its layout width, never its bounding box, which a transform would scale.
   */
  const reserve = (cell: HTMLTableCellElement) => {
    const measure = (): void => {
      reservations.set(cell, cell.offsetWidth);
    };
    measure();
    const disconnect = observeResize(cell, measure);
    return () => {
      disconnect?.();
      reservations.delete(cell);
    };
  };

  /** Whether Tab reaches anything inside the table; null before it is known. */
  let hasTabStop = $state<boolean | null>(null);
  /** Keep a table that scrolls reachable while nothing inside it is. */
  const followTabStops = (table: HTMLTableElement) =>
    watchTabStops(table, (has) => {
      hasTabStop = has;
    });
  // Before scripts run only a sort and the settings are links. A column's own
  // content is not guessed: a wrong guess costs one tab stop, not the scroll.
  const hasLinks = $derived(
    linked &&
      (settings !== undefined || headings.some(({ sortable }) => sortable)),
  );

  // The tracks a row draws: selection, the columns, the settings cell.
  const tracks = $derived(
    Number(selectable) + drawn.length + Number(settings !== undefined),
  );
  const {
    class: tableClass,
    style: tableStyle,
    ...tableRest
  } = $derived(tableProps ?? {});
</script>

{#snippet row(entry: DisplayEntry, placement?: EntryPlacement)}{#if entry.kind === "status"}<StatusRow status={entry.status} content={statusContent} span={tracks} {placement} />{:else}<Row channels={scopes.readRow(entry.rowId)} columns={drawn} {selectable} getRowLabel={getRowLabel as RowLabeller | undefined} {placement} />{/if}{/snippet}

<!-- First, so that what each column draws is known before the header is drawn, by a server's one pass too. A native table follows, bounded as its own scroll viewport where its rows are virtualized, and counting every logical row, the header's included, so a row that is not mounted is still counted. It is drawn on one shared track list: its stylesheet lays rows out as grids, so no row sizes itself by its content. -->
{@render children?.()}<div {...rest} class={["ds data-table", className]}>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <table {...tableRest} bind:this={tableRef} tabindex={(hasTabStop ?? hasLinks) ? -1 : 0} {id} class={["table dense", virtualized !== undefined && "bounded", tableClass]} style={tableStyle} style:--data-table-columns={solved.template ?? undefined} aria-label={label} aria-busy={busy} aria-rowcount={virtualized === undefined ? undefined : entries.length + 1} {@attach measureTable} {@attach followTabStops}>
    <thead class="header"><tr bind:this={headerRowRef} class="row" aria-rowindex={virtualized === undefined ? undefined : 1}>{#if selectable}<SelectAllCell ids={scopes.ids} {reserve} />{/if}{#each headings as heading, at (heading.column.id)}<HeaderCell {heading} precedence={places.get(heading.field) ?? null} primary={heading.column.id === primary} destination={heading.sortable && !scope.scripted ? sort.machine.spellHref({ kind: "cycle", column: heading.column.id, field: heading.field }) : null} reason={refusal?.column === heading.column.id ? refusal.text : null} onsort={sort.machine.change} onclearrefusal={sort.machine.dismissRefusal} columnsReason={waiting} onchangecolumn={(change) => arrangement.machine.change(heading.column.id, change)} interaction={geometry.interaction} bounds={readSizingBounds(assertInvariant(layout.declared[heading.column.id], "the layout declares every column shown"))} width={assertInvariant(solved.widths.at(at), "a solved width for every column shown")} />{/each}{#if settings}<SettingsCell {settings} {arrangement} {reserve} />{/if}</tr></thead>
    {#if virtualized}{@const Body = virtualized.body}<Body {entries} {row} model={result.rows} tracks={solved.template ?? undefined} estimatedRowHeight={virtualized.estimatedRowHeight} scripted={scope.scripted} />{:else}<tbody class="ds data-table-body">{#each entries as entry (entry.id)}{@render row(entry)}{/each}</tbody>{/if}
  </table>
  {#if scope.region}<Announcer announcer={scope.region} />{/if}
</div>

<!-- @component
The data table presents structured data in rows and columns, with sorting,
row selection, inline editing, column management and grouping. It suits
application products where users work with medium to large datasets, and it
adapts across viewport sizes. Use it for machine inventories, user lists and
job histories, where users compare records attribute by attribute. Each of
its parts is documented as a separate subcomponent.

It reads the enclosing root, whose live region says what its controls did, or
the `provider` it is given: a table given one is its own root, with its own
words and its own live region. This implementation draws the provider's rows
as a native table, with sorting, selection, resizing, column settings and
optional virtualization; no inline editing or grouping yet. What a column
draws goes between its tags, as the list's own `<columns.Content>` parts.

`import { DataViewsTable } from "@canonical/dataviews-svelte";`

@throws With neither a provider nor a root; over a provider
`createDataViewsProvider` did not build; over columns that `createColumns`
did not make, a copy of its list included, or declared for another
collection than its provider's; over a `virtualization` that `virtualizeRows`
did not return; and drawing a column that shows no field
and has no cell of its own.

@implements ds:apps.pattern.datatable

@experimental Pre-release: the whole surface is still settling, and this
name may change or move.
-->
