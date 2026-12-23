import {
  cycleSortTerm,
  DISPLAY_STATUS_PHASES,
  describeStatus,
  isPlainClick,
  listDisplayEntries,
  type RowScopes,
  readPageSelection,
  readRowName,
  resolveDisplayStatus,
  resolveEffectiveOrdering,
  spellFieldValue,
} from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { repeat } from "lit/directives/repeat.js";
import type { RootScope } from "../context/rootContext.js";
import observe from "../directives/observe.js";
import stats from "../stats.js";
import type { DrawnColumn } from "../types.js";

export type TableView = {
  readonly scope: RootScope;
  readonly scopes: RowScopes;
  readonly columns: readonly DrawnColumn[];
  readonly label: string;
  readonly settings: boolean;
  readonly hydrated: boolean;
};

const ariaSort = { asc: "ascending", desc: "descending" } as const;

const renderHeader = (view: TableView, column: DrawnColumn): unknown => {
  const { provider, messages } = view.scope;
  const { query } = provider.store;
  const { slice, window } = query.state.get();
  const { sort, group } = slice;
  const field = column.field ?? column.id;
  const { terms } = resolveEffectiveOrdering(
    { sort, group },
    provider.capabilities.sort,
  );
  const at = terms.findIndex((term) => term.field === field);
  const term = terms[at];
  const labelId = `header-${column.id}`;
  const describedBy = term === undefined ? undefined : `${labelId}-sort`;
  const sortable =
    column.sortable === true &&
    provider.capabilities.sort.fields.includes(field);
  const activate = (additive: boolean): void => {
    query.setSort(cycleSortTerm(query.state.get().slice.sort, field, additive));
  };
  const renderControl = (): unknown => {
    const mark =
      term === undefined
        ? nothing
        : html`<span aria-hidden="true">${term.direction === "asc" ? "▲" : "▼"}</span>`;
    if (!sortable) {
      return html`<span id=${labelId}>${column.header}</span>`;
    }
    const href = query.spellHref({
      slice: { ...slice, sort: cycleSortTerm(sort, field, false) },
      window: { ...window, page: 1, cursor: null },
    });
    return html`<a
      id=${labelId}
      class="sort"
      href=${ifDefined(href ?? undefined)}
      aria-describedby=${ifDefined(describedBy)}
      @click=${(event: MouseEvent) => {
        if (event.shiftKey || isPlainClick(event)) {
          event.preventDefault();
          activate(event.shiftKey);
        }
      }}
    >${column.header}${mark}</a>`;
  };

  return html`<th
    scope="col"
    aria-labelledby=${labelId}
    aria-sort=${ifDefined(at === 0 && term !== undefined ? ariaSort[term.direction] : undefined)}
  >${renderControl()}${
    term === undefined
      ? nothing
      : html`<span id=${`${labelId}-sort`} hidden>${messages.sortPrecedence({
          direction: term.direction,
          position: at + 1,
          total: terms.length,
        })}</span>`
  }</th>`;
};

const renderCell = (
  view: TableView,
  column: DrawnColumn,
  rowId: string,
): unknown => {
  stats.cellTemplates += 1;
  const channels = view.scopes.readRow(rowId);
  const name = column.field ?? column.id;
  const field = channels.fields[name];
  if (field === undefined) {
    throw new Error(`no channel observes the field "${name}"`);
  }
  const { cell } = column;
  const content =
    cell === undefined
      ? observe(field, (value) =>
          spellFieldValue(name, value, view.scope.names),
        )
      : observe(channels.record, (record) =>
          cell({
            value: field.get(),
            record,
            rowId,
            selected: channels.selected,
          }),
        );
  return html`<td>${
    column.slotted === true
      ? html`<slot name=${`${name}:${rowId}`}></slot>`
      : content
  }</td>`;
};

const renderRow = (view: TableView, rowId: string): unknown => {
  stats.rowTemplates += 1;
  const { hydrated } = view;
  const { provider, messages } = view.scope;
  const { selected } = view.scopes.readRow(rowId);
  const { name } = readRowName({
    id: rowId,
    label: null,
    header: null,
    drawsHeader: false,
  });
  return html`<tr aria-selected=${hydrated ? observe(selected, String) : nothing}>
    <td class="selection"><input
      type="checkbox"
      aria-label=${messages.selectRow(name)}
      ?disabled=${!hydrated}
      .checked=${observe(selected)}
      @change=${() => provider.store.selection.toggle(rowId)}
    /></td>
    ${view.columns.map((column) => renderCell(view, column, rowId))}
    ${view.settings ? html`<td class="settings"></td>` : nothing}
  </tr>`;
};

const renderSelectAll = ({ hydrated, scope, scopes }: TableView): unknown => {
  const { selection } = scope.provider.store;
  const read = () => readPageSelection(selection, scopes.ids.get());
  return html`<input
    type="checkbox"
    aria-label=${scope.messages.selectAllRows({ noun: scope.names.noun })}
    ?disabled=${!hydrated}
    .checked=${observe(selection.state, () => read().checked)}
    .indeterminate=${observe(selection.state, () => read().mixed)}
    @change=${() => read().toggle()}
  />`;
};

/** The whole native table, so every row is parsed inside a table. */
export default function renderTable(view: TableView): unknown {
  stats.tableRenders += 1;
  const { messages, names, provider } = view.scope;
  const result = provider.store.result.state.get();
  const entries = listDisplayEntries({
    rowIds: view.scopes.ids.get(),
    status: resolveDisplayStatus(provider.store.query.state.get(), result),
  });
  return html`<table
    class="ds data-table"
    aria-label=${view.label}
    aria-busy=${String(result.pendingRequestId !== null)}
  >
    <thead>
      <tr>
        <th scope="col" class="selection">${renderSelectAll(view)}</th>
        ${view.columns.map((column) => renderHeader(view, column))}
        ${view.settings ? html`<td class="settings"><ds-data-table-settings-menu></ds-data-table-settings-menu></td>` : nothing}
      </tr>
    </thead>
    <tbody>
      ${repeat(
        entries,
        ({ id }) => id,
        (entry) =>
          entry.kind === "record"
            ? renderRow(view, entry.rowId)
            : html`<tr class="status"><td
                role=${ifDefined(DISPLAY_STATUS_PHASES[entry.status.status] === "terminal" ? "status" : undefined)}
                colspan=${view.columns.length + (view.settings ? 2 : 1)}
              >${describeStatus(entry.status, messages, names)}</td></tr>`,
      )}
    </tbody>
  </table>`;
}
