import {
  type ColumnControls,
  DISPLAY_STATUS_PHASES,
  describeStatus,
  isPlainClick,
  listDisplayEntries,
  type RowScopes,
  readPageSelection,
  readRowName,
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
import renderMenu, { type MenuItem } from "./renderMenu.js";

export type TableView = {
  readonly scope: RootScope;
  readonly scopes: RowScopes;
  readonly sort: SortControls;
  readonly controls: ColumnControls<DrawnColumn>;
  readonly label: string;
  readonly selectable: boolean;
  readonly settings: boolean;
  readonly hydrated: boolean;
};

const ariaSort = { asc: "ascending", desc: "descending" } as const;

/** The one column whose heading says what orders the rows first. */
const findPrimary = ({ controls, sort }: TableView): string | undefined => {
  const { places } = sort.state.get();
  return controls.state
    .get()
    .shown.find(({ field, id }) => places.get(field ?? id)?.position === 1)?.id;
};

const isSortable = ({ scope }: TableView, column: DrawnColumn): boolean => {
  const { fields, terms } = scope.provider.capabilities.sort;
  return (
    column.sortable === true &&
    terms !== 0 &&
    fields.includes(column.field ?? column.id)
  );
};

const listHeaderItems = (
  view: TableView,
  column: DrawnColumn,
): readonly MenuItem[] => {
  const { controls, scope, sort } = view;
  const { messages } = scope;
  const { settings, waiting } = controls.state.get();
  const setting = settings.find((one) => one.column.id === column.id);
  const field = column.field ?? column.id;
  const item = (
    label: string,
    choose: () => void,
    disabled = false,
  ): MenuItem => ({ label, choose, disabled, href: null });
  const isStated = sort.state
    .get()
    .stated.some((term) => term.field === field);
  const sorts = isSortable(view, column)
    ? [
        item(messages.sortAscending, () =>
          sort.change({ kind: "place", field, direction: "asc" }),
        ),
        item(messages.sortDescending, () =>
          sort.change({ kind: "place", field, direction: "desc" }),
        ),
        ...(isStated
          ? [
              item(messages.removeFromSort, () =>
                sort.change({ kind: "remove", field }),
              ),
            ]
          : []),
      ]
    : [];
  // Which columns may be hidden at all is the core's rule, not in its state.
  const isHideable = column.hideable !== false && column.rowHeader !== true;
  const changes = (
    [
      ["hide", messages.hideColumn],
      ["move-left", messages.moveColumnLeft],
      ["move-right", messages.moveColumnRight],
    ] as const
  )
    .filter(([change]) => change !== "hide" || isHideable)
    .map(([change, label]) =>
      item(
        label,
        () => controls.change(column.id, change),
        waiting !== null || setting?.changes[change] !== true,
      ),
    );
  return [
    ...(waiting === null ? [] : [item(waiting, () => {}, true)]),
    ...sorts,
    ...changes,
  ];
};

const listSettings = ({ controls, scope }: TableView): readonly MenuItem[] => {
  const { messages } = scope;
  const { settings, resettable, waiting } = controls.state.get();
  const words = {
    hide: messages.hideNamedColumn,
    show: messages.showNamedColumn,
    "move-left": messages.moveNamedColumnLeft,
    "move-right": messages.moveNamedColumnRight,
  };
  return [
    ...(waiting === null
      ? []
      : [{ label: waiting, disabled: true, href: null, choose: () => {} }]),
    ...settings.flatMap(({ column, hidden, changes }) =>
      ([hidden ? "show" : "hide", "move-left", "move-right"] as const).map(
        (change) => {
          const isFixed =
            change === "hide" &&
            (column.hideable === false || column.rowHeader === true);
          return {
            label: isFixed
              ? messages.columnAlwaysShown(column.header)
              : words[change](column.header),
            disabled: waiting !== null || (!isFixed && !changes[change]),
            href: controls.spellHref({ column: column.id, change }),
            choose: () => controls.change(column.id, change),
          };
        },
      ),
    ),
    {
      label: messages.resetTableSettings,
      disabled: waiting !== null || !resettable,
      href: controls.spellHref("reset"),
      choose: controls.reset,
    },
  ];
};

const renderSettings = (view: TableView): unknown => {
  const items = listSettings(view);
  return html`<td class="settings" data-control="settings">${renderMenu(
    {
      id: "table-settings",
      label: view.scope.messages.tableSettings,
      // Before scripts run, with no address, nothing in it would work.
      disabled: !view.hydrated && items.every(({ href }) => href === null),
      items,
    },
  )}</td>`;
};

const renderHeader = (view: TableView, column: DrawnColumn): unknown => {
  const { scope, sort, hydrated } = view;
  const { messages } = scope;
  const { places, refusal } = sort.state.get();
  const field = column.field ?? column.id;
  const place = places.get(field);
  const labelId = `header-${column.id}`;
  const describedBy = ifDefined(
    place === undefined ? undefined : `${labelId}-sort`,
  );
  const href = hydrated ? null : sort.spellHref({ kind: "cycle", field });
  const sortable = isSortable(view, column) && (hydrated || href !== null);
  const mark =
    place === undefined
      ? nothing
      : html`<span aria-hidden="true">${place.direction === "asc" ? "▲" : "▼"}</span>`;
  const renderControl = (): unknown => {
    if (!sortable) {
      return html`<span id=${labelId}>${column.header}</span>${mark}`;
    }
    // A link before scripts run, a button after; neither without an address.
    return href === null
      ? html`<button
          type="button"
          id=${labelId}
          class="sort"
          aria-describedby=${describedBy}
          @click=${({ shiftKey }: MouseEvent) =>
            sort.change({ kind: "cycle", field, additive: shiftKey })}
        >${column.header}${mark}</button>`
      : html`<a
          id=${labelId}
          class="sort"
          href=${href}
          aria-describedby=${describedBy}
        >${column.header}${mark}</a>`;
  };

  const items = hydrated ? listHeaderItems(view, column) : [];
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
    aria-sort=${ifDefined(place !== undefined && findPrimary(view) === column.id ? ariaSort[place.direction] : undefined)}
  >${renderControl()}${
    place === undefined
      ? nothing
      : html`<span id=${`${labelId}-sort`} hidden>${messages.sortPrecedence({
          direction: place.direction,
          position: place.position,
          total: place.count,
        })}</span>`
  }${refusal?.field === field ? html`<span class="refusal">${refusal.text}</span>` : nothing}${
    items.some(({ disabled }) => !disabled)
      ? renderMenu({
          id: `menu-${column.id}`,
          label: messages.columnOptions(column.header),
          items,
        })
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

/** Whether Tab reaches anything of the table's own: it scrolls by itself if not. */
const hasTabStop = (view: TableView): boolean => {
  const { controls, hydrated, selectable, settings, sort } = view;
  const { shown } = controls.state.get();
  if (!hydrated) {
    return (
      shown.some(
        (column) =>
          isSortable(view, column) &&
          sort.spellHref({
            kind: "cycle",
            field: column.field ?? column.id,
          }) !== null,
      ) ||
      (settings && controls.spellHref("reset") !== null)
    );
  }
  return (
    selectable ||
    settings ||
    shown.some((column) =>
      listHeaderItems(view, column).some(({ disabled }) => !disabled),
    )
  );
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
  const { shown } = view.controls.state.get();
  const span = shown.length + Number(view.selectable) + Number(view.settings);
  return html`<table
    class="ds data-table"
    tabindex=${hasTabStop(view) ? nothing : "0"}
    aria-label=${view.label}
    aria-busy=${String(result.pendingRequestId !== null)}
  >
    <thead>
      <tr>
        ${view.selectable ? html`<th scope="col" class="selection">${renderSelectAll(view)}</th>` : nothing}
        ${repeat(
          shown,
          ({ id }) => id,
          (column) => renderHeader(view, column),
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
