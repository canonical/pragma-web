<script
  lang="ts"
  generics="TRow extends object, TValues extends object"
>
  import type {
    DisplayStatus,
    RowRecord,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    assertColumnsOver,
    assertInvariant,
    createColumnControls,
    createRowScopes,
    createSortControls,
    DISPLAY_STATUS_PHASES,
    describeStatus,
    listDisplayEntries,
    readPageSelection,
    readSizingBounds,
    resolveDisplayStatus,
    resolveTableGeometry,
  } from "@canonical/dataviews-core/bindings";
  import { watchTabStops } from "@canonical/dataviews-core/focus";
  import { type Snippet, untrack } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import type { DeclaredColumns } from "../../types/api/columns.js";
  import { readDeclared } from "../columns/createColumns.js";
  import { type ColumnRegistry, setRegistry } from "../columns/types.js";
  import { getRoot } from "../DataViews/context.js";
  import { serveFocus } from "../focus/followFocus.svelte.js";
  import useSteadyFocus from "../focus/useSteadyFocus.svelte.js";
  import readChannel from "../reactivity/readChannel.js";
  import useMachine from "../reactivity/useMachine.svelte.js";
  import { setTable } from "./context.js";
  import HeaderCell from "./HeaderCell.svelte";
  import Row from "./Row.svelte";
  import type { GetRowLabel, HeadedColumn } from "./types.js";

  let {
    columns,
    id,
    label,
    selectable = false,
    getRowLabel,
    settings,
    status: drawStatus,
    children,
  }: {
    columns: DeclaredColumns<TRow, TValues>;
    /** Keeps the viewer's arrangement, under `table.<id>.*`. */
    id?: string | undefined;
    label: string;
    selectable?: boolean | undefined;
    getRowLabel?: GetRowLabel<TRow> | undefined;
    /** The settings cell, such as `<DataTableSettingsMenu />`. */
    settings?: Snippet | undefined;
    status?: Snippet<[DisplayStatus]> | undefined;
    children?: Snippet | undefined;
  } = $props();

  const root = getRoot();
  const { store } = $derived(root.provider);

  const headed = $derived.by((): readonly HeadedColumn[] => {
    if (settings && !id) {
      throw new Error(
        "DataViewsTable takes an id with settings: its settings are kept under it",
      );
    }
    assertColumnsOver(
      readDeclared(columns),
      root.provider.collection,
      "DataViewsTable",
    );
    return columns.map((column) => ({
      ...column,
      header:
        column.header ??
        (column.field === undefined
          ? column.id
          : root.names.readFieldLabel(column.field)),
    }));
  });

  const arrangement = useMachine(
    createColumnControls<
      readonly SchemaFieldDefinition[],
      RowRecord,
      string,
      HeadedColumn
    >,
    () => ({
      table: id,
      columns: headed,
      sayHeading: (column, write) => write(column.header),
    }),
  );
  setTable({ columns: arrangement });
  const { shown, headings, waiting, geometry } = $derived(arrangement.state);
  useSteadyFocus(() => shown);
  const sort = useMachine(createSortControls, () => ({
    columns: arrangement.machine.state,
  }));
  const { places, primary, refusal, linked } = $derived(sort.state);

  // What the application draws in place of a value or a heading.
  const contents = new SvelteSet<Parameters<ColumnRegistry["register"]>[0]>();
  setRegistry({
    get columns() {
      return columns;
    },
    register(entry) {
      contents.add(entry);
      return () => {
        contents.delete(entry);
      };
    },
  });
  /** Of two contents for one column, the one that started last. */
  const readContent = (columnId: string) =>
    [...contents].findLast(({ column }) => column === columnId);

  /** A heading's own content, for a column that has something to draw. */
  const readHeading = ({ id: columnId, field }: HeadedColumn) => {
    const content = readContent(columnId);
    if (field === undefined && content?.cell === undefined) {
      throw new Error(
        `The column "${columnId}" shows no field, so it needs content with a cell`,
      );
    }
    return content?.header;
  };

  const scopes = $derived(
    createRowScopes({
      result: store.result.state,
      selection: store.selection.state,
      fields: shown.flatMap(({ field }) => field ?? []),
    }),
  );
  // Publishes the rows into their channels while mounted; only another
  // provider or other fields start it again.
  $effect(() => {
    const { observe } = scopes;
    return untrack(observe);
  });
  const ids = $derived(readChannel(scopes.ids));
  const result = $derived(readChannel(store.result.state));
  const entries = $derived(
    listDisplayEntries({
      rowIds: ids,
      status: resolveDisplayStatus(readChannel(store.query.state), result),
    }),
  );
  const page = $derived.by(() => {
    readChannel(store.selection.state);
    return readPageSelection(store.selection, ids);
  });

  let content = $state<DOMRectReadOnly>();
  let selectWidth = $state(0);
  let settingsWidth = $state(0);
  const layout = $derived(readChannel(geometry.layout));
  const { widths, template } = $derived(
    resolveTableGeometry({
      columns: shown.map((column) => column.id),
      layout,
      interaction: readChannel(geometry.interaction.state),
      available: content?.width ?? null,
      reserved: (selectable ? selectWidth : 0) + (settings ? settingsWidth : 0),
    }),
  );

  // Before scripts run, only the links of a heading or the settings take Tab.
  let hasTabStop = $state<boolean | null>(null);
  const hasLinks = $derived(
    linked && (settings !== undefined || headings.some((one) => one.sortable)),
  );
</script>

<!-- First: what each column draws is known before the header is drawn. -->
{@render children?.()}
<div class="ds data-table">
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <table
    {id}
    class="table dense"
    tabindex={(hasTabStop ?? hasLinks) ? -1 : 0}
    aria-label={label}
    aria-busy={result.pendingRequestId !== null}
    style:--data-table-columns={template}
    bind:contentRect={content}
    {@attach (table) =>
      watchTabStops(table, (has) => {
        hasTabStop = has;
      })}
  >
    <thead class="header">
      <tr class="row" {@attach serveFocus(() => arrangement.machine, () => ({ onlyIfLost: true }))}>
        {#if selectable}
          <th
            scope="col"
            class="ds data-table-select-all-cell"
            bind:offsetWidth={selectWidth}
          >
            <input
              type="checkbox"
              bind:checked={() => page.checked, () => page.toggle()}
              indeterminate={page.mixed}
              disabled={!root.hydrated}
              aria-label={root.messages.selectAllRows({
                noun: root.names.noun,
              })}
            />
          </th>
        {/if}
        {#each headings as heading, at (heading.column.id)}
          {@const { column, field } = heading}
          <HeaderCell
            {heading}
            content={readHeading(column)}
            {waiting}
            sort={sort.machine}
            place={places.get(field)}
            isPrimary={column.id === primary}
            refusal={refusal !== null &&
            (refusal.column ?? column.id) === column.id &&
            refusal.field === field
              ? refusal.text
              : null}
            interaction={geometry.interaction}
            width={widths[at] ?? 0}
            bounds={readSizingBounds(
              assertInvariant(
                layout.declared[column.id],
                "a declared sizing for every column",
              ),
            )}
            onchange={(change) => arrangement.machine.change(column.id, change)}
          />
        {/each}
        {#if settings}
          <th
            scope="col"
            class="ds data-table-settings-cell"
            data-control="settings"
            bind:offsetWidth={settingsWidth}>{@render settings()}</th
          >
        {/if}
      </tr>
    </thead>
    <tbody class="ds data-table-body">
      {#each entries as entry (entry.id)}
        {#if entry.kind === "status"}
          {@const { status } = entry}
          <tr class="ds data-table-status-row" data-status={status.status}>
            <td
              class="cell"
              colspan={shown.length + Number(selectable) + Number(!!settings)}
            >
              <span
                role={DISPLAY_STATUS_PHASES[status.status] === "terminal"
                  ? "status"
                  : undefined}
                >{#if drawStatus}{@render drawStatus(status)}{:else}{describeStatus(
                    status,
                    root.messages,
                    root.names,
                  )}{/if}</span
              >
            </td>
          </tr>
        {:else}
          <Row
            channels={scopes.readRow(entry.rowId)}
            columns={shown}
            {selectable}
            getRowLabel={getRowLabel as GetRowLabel | undefined}
            readCell={(columnId) => readContent(columnId)?.cell}
          />
        {/if}
      {/each}
    </tbody>
  </table>
</div>
