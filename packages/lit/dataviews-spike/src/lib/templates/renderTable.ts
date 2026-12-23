import {
  type ColumnControls,
  type ColumnHeading,
  type ColumnSizing,
  DISPLAY_STATUS_PHASES,
  describeStatus,
  isPlainClick,
  listDisplayEntries,
  type RowScopes,
  readPageSelection,
  readApplicability,
  readRowName,
  readSizingBounds,
  resolveDisplayStatus,
  type SortControls,
  spellFieldValue,
} from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { repeat } from "lit/directives/repeat.js";
import type { RootScope } from "../context/rootContext.js";
import observe from "../directives/observe.js";
import stats from "../stats.js";
import type { DrawnColumn } from "../types.js";
import renderMenu, { type DrawnItem } from "./renderMenu.js";

export type TableView = {
  readonly scope: RootScope;
  readonly scopes: RowScopes;
  readonly sort: SortControls;
  readonly controls: ColumnControls<DrawnColumn>;
  readonly label: string;
  readonly selectable: boolean;
  readonly settings: boolean;
  readonly hydrated: boolean;
  /** The tracks as declared; measured ones are written over them. */
  readonly template: string;
  readonly widths: readonly number[];
  /** Whether Tab reaches anything in the table, which scrolls by itself if not. */
  readonly hasTabStop: boolean;
};

type Heading = ColumnHeading<DrawnColumn>;

const ariaSort = { asc: "ascending", desc: "descending" } as const;

const listHeaderItems = (
  { controls, sort }: TableView,
  column: DrawnColumn,
  { sort: sorts, column: changes }: NonNullable<ColumnHeading["menu"]>,
): readonly DrawnItem[] => [
  ...sorts.map(({ change, ...item }) => ({
    ...item,
    choose: () => sort.change(change),
  })),
  ...changes.map(({ change, ...item }) => ({
    ...item,
    choose: () => controls.change(column.id, change),
  })),
];

const listSettings = ({
  controls,
  scope,
}: TableView): readonly DrawnItem[] => {
  const { settings, resettable, waiting } = controls.state.get();
  return [
    ...settings.flatMap(({ column, items }) =>
      items.map(({ id, disabled, change, write }) => ({
        id: `${column.id}:${id}`,
        label: write(column.header),
        disabled,
        href: controls.spellHref({ column: column.id, change }),
        choose: () => controls.change(column.id, change),
      })),
    ),
    {
      id: "reset",
      label: scope.messages.resetTableSettings,
      disabled: waiting !== null || !resettable,
      href: controls.spellHref("reset"),
      choose: controls.reset,
    },
  ];
};

const renderSettings = (view: TableView): unknown => {
  const { linked, waiting } = view.controls.state.get();
  return html`<td class="settings" data-reserved data-control="settings">${renderMenu({
    id: "table-settings",
    label: view.scope.messages.tableSettings,
    // Before scripts run, with no address, nothing in it would work.
    disabled: !view.hydrated && !linked,
    linked,
    waiting,
    items: listSettings(view),
  })}</td>`;
};

const renderHeader = (
  view: TableView,
  heading: Heading,
  at: number,
): unknown => {
  const { controls, scope, sort, hydrated } = view;
  const { messages } = scope;
  const { linked, places, primary, refusal } = sort.state.get();
  const { geometry, waiting } = controls.state.get();
  const { appliesTo, column, field, menu } = heading;
  const change = { kind: "cycle", column: column.id, field } as const;
  const place = places.get(field);
  const labelId = `header-${column.id}`;
  const describedBy =
    [
      place === undefined ? null : `${labelId}-sort`,
      appliesTo === null ? null : `${labelId}-scope`,
    ]
      .filter((id) => id !== null)
      .join(" ") || nothing;
  const sortable = heading.sortable && (hydrated || linked);
  const mark =
    place === undefined
      ? nothing
      : html`<span aria-hidden="true">${place.direction === "asc" ? "▲" : "▼"}</span>`;
  const renderControl = (): unknown => {
    if (!sortable) {
      return html`<span id=${labelId}>${column.header}</span>${mark}`;
    }
    // A link before scripts run, a button after; neither without an address.
    return hydrated
      ? html`<button
          type="button"
          id=${labelId}
          class="sort"
          aria-describedby=${describedBy}
          @click=${({ shiftKey }: MouseEvent) =>
            sort.change({ ...change, additive: shiftKey })}
        >${column.header}${mark}</button>`
      : html`<a
          id=${labelId}
          class="sort"
          href=${sort.spellHref(change)}
          aria-describedby=${describedBy}
        >${column.header}${mark}</a>`;
  };

  return html`<th
    scope="col"
    data-control=${`heading:${column.id}`}
    @focusout=${({ currentTarget, relatedTarget }: FocusEvent) => {
      // The reason stands while the focus stays on the column.
      if (
        document.hasFocus() &&
        !(currentTarget as Element).contains(relatedTarget as Node | null)
      ) {
        sort.dismissRefusal();
      }
    }}
    aria-labelledby=${labelId}
    aria-describedby=${sortable ? nothing : describedBy}
    aria-sort=${place !== undefined && primary === column.id ? ariaSort[place.direction] : nothing}
  >${renderControl()}${
    place === undefined
      ? nothing
      : html`<span id=${`${labelId}-sort`} hidden>${messages.sortPrecedence({
          direction: place.direction,
          position: place.position,
          total: place.count,
        })}</span>`
  }${
    appliesTo === null
      ? nothing
      : html`<span id=${`${labelId}-scope`} hidden>${appliesTo}</span>`
  }${refusal?.column === column.id ? html`<span class="refusal">${refusal.text}</span>` : nothing}${
    hydrated && menu !== null
      ? renderMenu({
          id: `menu-${column.id}`,
          label: messages.columnOptions(column.header),
          waiting,
          items: listHeaderItems(view, column, menu),
        })
      : nothing
  }${
    heading.resizable && hydrated && waiting === null
      ? html`<ds-data-table-resize-handle
          .interaction=${geometry.interaction}
          .column=${column.id}
          .header=${column.header}
          .width=${view.widths[at] ?? 0}
          .bounds=${readSizingBounds(geometry.layout.get().declared[column.id] as ColumnSizing)}
          .labelledBy=${labelId}
          .scope=${scope}
        ></ds-data-table-resize-handle>`
      : nothing
  }</th>`;
};

const spellHeaderId = (rowId: string): string => `row-${rowId}`;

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
  const { messages, names, provider } = view.scope;
  // The record moves with its field, and says whether the field applies.
  const content = observe(channels.record, (record) => {
    if (readApplicability(provider, name, record) !== "applies") {
      return html`<span class="not-applicable">${messages.cellNotApplicable}</span>`;
    }
    return cell === undefined
      ? spellFieldValue(name, field.get(), names)
      : cell({
          value: field.get(),
          record,
          rowId,
          selected: channels.selected,
        });
  });
  const drawn =
    column.slotted === true
      ? html`<slot name=${`${name}:${rowId}`}></slot>`
      : content;
  return column.rowHeader === true
    ? html`<th scope="row" id=${spellHeaderId(rowId)}>${drawn}</th>`
    : html`<td>${drawn}</td>`;
};

const renderRow = (view: TableView, rowId: string): unknown => {
  stats.rowTemplates += 1;
  const { controls, hydrated, scope, selectable } = view;
  const { selected, fields } = view.scopes.readRow(rowId);
  const { shown, settings } = controls.state.get();
  const heading = settings.find(({ column }) => column.rowHeader)?.column;
  const field = heading?.field ?? heading?.id ?? "";
  const { name, fromHeader } = readRowName({
    id: rowId,
    label: null,
    header:
      heading === undefined
        ? null
        : spellFieldValue(field, fields[field]?.get(), scope.names),
    drawsHeader: heading?.cell !== undefined,
  });
  return html`<tr
    aria-selected=${hydrated && selectable ? observe(selected, String) : nothing}
    aria-labelledby=${fromHeader ? spellHeaderId(rowId) : nothing}
    aria-label=${heading === undefined || fromHeader ? nothing : name}
  >
    ${
      selectable
        ? html`<td class="selection"><input
            type="checkbox"
            aria-label=${scope.messages.selectRow(name)}
            ?disabled=${!hydrated}
            .checked=${observe(selected)}
            @change=${() => scope.provider.store.selection.toggle(rowId)}
          /></td>`
        : nothing
    }
    ${repeat(
      shown,
      ({ id }) => id,
      (column) => renderCell(view, column, rowId),
    )}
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
  const { headings, shown } = view.controls.state.get();
  const span = shown.length + Number(view.selectable) + Number(view.settings);
  return html`<table
    class="ds data-table"
    style=${`--columns: ${view.template}`}
    tabindex=${view.hasTabStop ? nothing : "0"}
    aria-label=${view.label}
    aria-busy=${String(result.pendingRequestId !== null)}
  >
    <thead>
      <tr>
        ${view.selectable ? html`<th scope="col" class="selection" data-reserved>${renderSelectAll(view)}</th>` : nothing}
        ${repeat(
          headings,
          ({ column }) => column.id,
          (heading, at) => renderHeader(view, heading, at),
        )}
        ${view.settings ? renderSettings(view) : nothing}
      </tr>
    </thead>
    <tbody>
      ${repeat(
        entries,
        ({ id }) => id,
        (entry) =>
          entry.kind === "record"
            ? renderRow(view, entry.rowId)
            : html`<tr class="status"><td colspan=${span}><span
                role=${ifDefined(DISPLAY_STATUS_PHASES[entry.status.status] === "terminal" ? "status" : undefined)}
              >${describeStatus(entry.status, messages, names)}</span></td></tr>`,
      )}
    </tbody>
  </table>`;
}
