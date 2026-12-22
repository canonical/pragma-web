import type {
  DataViewsMessages,
  DataViewsState,
  SortTerm,
} from "@canonical/dataviews-core";
import {
  cycleSortTerm,
  type RowScopes,
  readProviderHost,
  resolveDisplayStatus,
  resolveEffectiveOrdering,
} from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { repeat } from "lit/directives/repeat.js";
import type { AnyProvider } from "../context/rootContext.js";
import flag from "../directives/flag.js";
import observe from "../directives/observe.js";
import stats from "../stats.js";
import type { AnyColumn } from "../types.js";
import {
  describeStatus,
  isPlainClick,
  spellPrimitiveValue,
} from "../utils/index.js";

export type TableView = {
  readonly provider: AnyProvider;
  readonly state: DataViewsState;
  readonly scopes: RowScopes;
  readonly rowIds: readonly string[];
  readonly columns: readonly AnyColumn[];
  readonly label: string;
  readonly settings: boolean;
  readonly messages: DataViewsMessages;
  readonly hydrated: boolean;
  /** Keep the sort link and take its click over, or swap in a button. */
  readonly sortControl: "link" | "button";
  /** Bind selection part by part, or read it in the element's own render. */
  readonly selectionBinding: "part" | "host";
};

const ariaSort = { asc: "ascending", desc: "descending" } as const;

const renderHeader = (view: TableView, column: AnyColumn): unknown => {
  const { provider, state, messages } = view;
  const { slice, window } = state;
  const { sort, group } = slice;
  const terms = resolveEffectiveOrdering(
    { sort, group },
    provider.capabilities.sort,
  ).terms;
  const at = terms.findIndex((term) => term.field === column.field);
  const term = terms[at];
  const labelId = `header-${column.field}`;
  const describedBy = term === undefined ? undefined : `${labelId}-sort`;
  const sortable =
    column.sortable === true &&
    provider.capabilities.sort.fields.includes(column.field);

  const activate = (additive: boolean): void => {
    const current: readonly SortTerm[] = provider.state.get().slice.sort;
    provider.setSort(cycleSortTerm(current, column.field, additive));
  };
  const renderControl = (): unknown => {
    const mark =
      term === undefined
        ? nothing
        : html`<span aria-hidden="true">${term.direction === "asc" ? "▲" : "▼"}</span>`;
    if (!sortable) {
      return html`<span id=${labelId}>${column.header}</span>`;
    }
    if (view.sortControl === "button" && view.hydrated) {
      return html`<button
        type="button"
        id=${labelId}
        class="sort"
        aria-describedby=${ifDefined(describedBy)}
        @click=${(event: MouseEvent) => activate(event.shiftKey)}
      >${column.header}${mark}</button>`;
    }
    const params = readProviderHost(provider).spellQuery({
      slice: { ...slice, sort: cycleSortTerm(sort, column.field, false) },
      window: { ...window, page: 1, cursor: null },
    });
    return html`<a
      id=${labelId}
      class="sort"
      href=${ifDefined(params === null ? undefined : `?${params}`)}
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
  column: AnyColumn,
  rowId: string,
): unknown => {
  stats.cellTemplates += 1;
  const channels = view.scopes.readRow(rowId);
  const field = channels.fields[column.field];
  if (field === undefined) {
    throw new Error(`no channel observes the field "${column.field}"`);
  }
  const { cell } = column;
  const content =
    cell === undefined
      ? observe(field, spellPrimitiveValue)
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
      ? html`<slot name=${`${column.field}:${rowId}`}></slot>`
      : content
  }</td>`;
};

const renderRow = (view: TableView, rowId: string): unknown => {
  stats.rowTemplates += 1;
  const { provider, hydrated, messages, selectionBinding } = view;
  const { selected } = view.scopes.readRow(rowId);
  const byPart = selectionBinding === "part";
  return html`<tr aria-selected=${
    !hydrated
      ? nothing
      : byPart
        ? observe(selected, String)
        : String(selected.get())
  }>
    <td class="selection"><input
      type="checkbox"
      aria-label=${messages.selectRow(rowId)}
      ?disabled=${!hydrated}
      .checked=${byPart ? observe(selected) : flag(selected.get())}
      @change=${() => provider.selection.toggle(rowId)}
    /></td>
    ${view.columns.map((column) => renderCell(view, column, rowId))}
    ${view.settings ? html`<td class="settings"></td>` : nothing}
  </tr>`;
};

const renderSelectAll = (view: TableView): unknown => {
  const { rowIds } = view;
  const { selection } = view.provider;
  const count = (ids: ReadonlySet<string>): number =>
    rowIds.filter((id) => ids.has(id)).length;
  return html`<input
    type="checkbox"
    aria-label=${view.messages.selectAllRows}
    ?disabled=${!view.hydrated}
    .checked=${observe(selection.state, ({ ids }) => rowIds.length > 0 && count(ids) === rowIds.length)}
    .indeterminate=${observe(selection.state, ({ ids }) => {
      const selected = count(ids);
      return selected > 0 && selected < rowIds.length;
    })}
    @change=${(event: Event) =>
      (event.target as HTMLInputElement).checked
        ? selection.add(rowIds)
        : selection.remove(rowIds)}
  />`;
};

/** The whole native table, so every row is parsed inside a table. */
export default function renderTable(view: TableView): unknown {
  stats.tableRenders += 1;
  const status = resolveDisplayStatus(view.state);
  return html`<table
    class="ds data-table"
    aria-label=${view.label}
    aria-busy=${String(view.state.pendingRequestId !== null)}
  >
    <thead>
      <tr>
        <th scope="col" class="selection">${renderSelectAll(view)}</th>
        ${view.columns.map((column) => renderHeader(view, column))}
        ${view.settings ? html`<td class="settings"><ds-data-table-settings-menu></ds-data-table-settings-menu></td>` : nothing}
      </tr>
    </thead>
    <tbody>
      ${
        status === null
          ? nothing
          : html`<tr class="status"><td colspan=${view.columns.length + (view.settings ? 2 : 1)}>${describeStatus(status, view.messages)}</td></tr>`
      }
      ${repeat(
        view.rowIds,
        (id) => id,
        (id) => renderRow(view, id),
      )}
    </tbody>
  </table>`;
}
