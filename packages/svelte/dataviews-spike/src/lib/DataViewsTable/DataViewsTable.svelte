<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  import type {
    DataViewsState,
    FieldNameOf,
    ReadonlyChannel,
    RowModel,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    areDisplayStatusesEqual,
    buildColumnTemplate,
    createRowScopes,
    cycleSortTerm,
    DISPLAY_STATUS_PHASES,
    listDisplayEntries,
    readProviderHost,
    resolveDisplayStatus,
    resolveEffectiveOrdering,
  } from "@canonical/dataviews-core/bindings";
  import { CheckboxInput } from "@canonical/svelte-ds-global-form";
  import { type Snippet, untrack } from "svelte";
  import type { ClassValue, HTMLTableAttributes } from "svelte/elements";
  import type {
    CellProps,
    DataTableColumn,
    DeclaredColumns,
    ValueAt,
  } from "../columns/types.js";
  import { getDataViewsRoot } from "../DataViews/context.js";
  import useDataViewsValue from "../reactivity/useDataViewsValue.svelte.js";
  import describeStatus from "../utils/describeStatus.js";
  import HeaderCell from "./HeaderCell.svelte";
  import Row from "./Row.svelte";

  type OwnProps = {
    columns: DeclaredColumns<TFields, TRow>;
    label: string;
    selectable?: boolean;
    class?: ClassValue;
    getRowLabel?: (row: TRow, rowId: string) => string;
  };
  type TableAttributes = Omit<
    HTMLTableAttributes,
    keyof OwnProps | "children" | FieldNameOf<TFields>
  >;
  // A field named as one of the table's own props has no snippet by name; it
  // is given its cell by `createColumns`.
  type Cells = {
    [TName in Exclude<FieldNameOf<TFields>, keyof OwnProps>]?: Snippet<
      [CellProps<ValueAt<TRow, TName>, TRow>]
    >;
  };

  let {
    columns,
    label,
    selectable = false,
    class: className,
    getRowLabel = (_row, rowId) => rowId,
    ...rest
  }: OwnProps & Cells & TableAttributes = $props();

  const root = getDataViewsRoot("DataViewsTable");
  const uid = $props.id();

  // The columns whose names carry a snippet are taken out of the attributes.
  const fields = $derived(new Set(columns.map(({ field }) => field)));
  const attributes = $derived(
    Object.fromEntries(
      Object.entries(rest).filter(([name]) => !fields.has(name)),
    ),
  );
  const readCell = (column: DataTableColumn<TRow>) =>
    column.cell ??
    ((rest as Record<string, unknown>)[column.field] as
      | Snippet<[CellProps<unknown, TRow>]>
      | undefined);

  const scopes = $derived(
    createRowScopes<TRow>({
      rows: root.provider.rows as unknown as ReadonlyChannel<RowModel<TRow>>,
      selection: root.provider.selection,
      fields: [...fields],
    }),
  );
  // Publishes row and selection changes into the row channels while mounted.
  // Only another provider or another set of columns starts it again.
  $effect(() => {
    const { observe } = scopes;
    return untrack(observe);
  });

  const state = useDataViewsValue(() => root.provider.state);
  const ids = useDataViewsValue(() => scopes.ids);
  const status = useDataViewsValue(() => root.provider.state, {
    select: (value: DataViewsState) => resolveDisplayStatus(value),
    isEqual: areDisplayStatusesEqual,
  });
  const entries = $derived(
    listDisplayEntries({ rowIds: ids.current, status: status.current }),
  );

  const { sort: declared } = $derived(root.provider.capabilities);
  const sort = useDataViewsValue(() => root.provider.state, {
    select: ({ slice }) => slice.sort,
  });
  const ordering = $derived(
    resolveEffectiveOrdering({ sort: sort.current, group: [] }, declared).terms,
  );
  const spellSort = (field: string): string | null => {
    const { slice, window } = state.current;
    return (
      readProviderHost(root.provider)
        .spellQuery({
          slice: { ...slice, sort: cycleSortTerm(slice.sort, field, false) },
          window: { ...window, page: 1, cursor: null },
        })
        ?.toString() ?? null
    );
  };

  const selection = useDataViewsValue(() => root.provider.selection.state);
  const selectedOnPage = $derived(
    ids.current.filter((id) => selection.current.ids.has(id)).length,
  );
  const template = $derived(
    buildColumnTemplate(
      columns.map(({ id, sizing }) => ({
        id,
        sizing: sizing ?? { kind: "flex", weight: 1, minPx: 96 },
      })),
      null,
    ),
  );
</script>

<table
  {...attributes}
  class={["ds data-table dense", className]}
  style:--data-table-columns={template}
  aria-label={label}
  aria-busy={state.current.pendingRequestId !== null}
>
  <thead class="header">
    <tr class="row">
      {#if selectable}
        <th scope="col" class="ds data-table-select-all-cell">
          <CheckboxInput
            bind:checked={
              () =>
                ids.current.length > 0 &&
                selectedOnPage === ids.current.length,
              (checked) =>
                root.provider.selection[checked ? "add" : "remove"](ids.current)
            }
            disabled={!root.hydrated}
            indeterminate={selectedOnPage > 0 &&
              selectedOnPage < ids.current.length}
            aria-label={root.messages.selectAllRows}
          />
        </th>
      {/if}
      {#each columns as column (column.id)}
        {@const sortable =
          column.sortable === true &&
          declared.terms !== 0 &&
          declared.fields.includes(column.field)}
        <HeaderCell
          id={`${uid}-${column.id}`}
          header={column.header}
          {sortable}
          position={ordering.findIndex(({ field }) => field === column.field)}
          {ordering}
          destination={sortable && !root.hydrated
            ? spellSort(column.field)
            : null}
          onsort={(additive) => {
            root.provider.setSort(
              cycleSortTerm(
                root.provider.state.get().slice.sort,
                column.field,
                additive,
              ),
            );
          }}
        />
      {/each}
    </tr>
  </thead>
  <tbody class="ds data-table-body">
    {#each entries as entry (entry.id)}
      {#if entry.kind === "status"}
        <tr class="ds data-table-status-row" data-status={entry.status.status}>
          <td class="cell" colspan={columns.length + Number(selectable)}>
            <span
              role={DISPLAY_STATUS_PHASES[entry.status.status] === "terminal"
                ? "status"
                : undefined}>{describeStatus(entry.status, root.messages)}</span
            >
          </td>
        </tr>
      {:else}
        <!-- Read once per row: a leaving row would ask for a scope that is
             gone, and `readRow` throws for it. -->
        {@const channels = scopes.readRow(entry.rowId)}
        <Row
          provider={root.provider}
          {channels}
          {columns}
          {selectable}
          {getRowLabel}
          {readCell}
        />
      {/if}
    {/each}
  </tbody>
</table>
