import type { SortDirection } from "@canonical/dataviews-core";
import type { ColumnHeading } from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import renderIcon from "../../../common/templates/renderIcon.js";
import renderHeaderMenu from "./renderHeaderMenu.js";
import renderResizeHandle from "./renderResizeHandle.js";
import type { HeadedColumn, TableView } from "./types.js";

const componentCssClassName = "ds data-table-header-cell";

const sortIcon = {
  asc: "chevron-up",
  desc: "chevron-down",
} as const satisfies Readonly<Record<SortDirection, string>>;

const ariaSort = {
  asc: "ascending",
  desc: "descending",
} as const satisfies Readonly<Record<SortDirection, string>>;

/**
 * Whether Shift was held as a sort button's key went down. A press made by a
 * key reports no modifier of its own, so the key that made it is noted.
 */
const shifted = new WeakSet<EventTarget>();

/**
 * One column's heading: its label, a control that sorts by it where it can,
 * what says its place in the ordering, its menu, and the handle on its edge.
 * The sort control is a link before scripts run and a button after, and
 * plain text where the column does not sort or nothing would work.
 *
 * @param view - What the table is drawn from.
 * @param heading - The column's heading, as the core lists it.
 * @param position - The column's place among the shown ones.
 * @returns The header cell.
 */
export default function renderHeaderCell(
  view: TableView,
  heading: ColumnHeading<HeadedColumn>,
  position: number,
): TemplateResult {
  const { scripted, sort } = view;
  const { messages } = view.scope;
  const { column, field, sortable, resizable, appliesTo, menu } = heading;
  const { places, primary, refusal } = sort.state.get();
  const held = view.controls.state.get().waiting !== null;
  const precedence = places.get(field) ?? null;
  const change = { kind: "cycle", column: column.id, field } as const;
  const destination = sortable && !scripted ? sort.spellHref(change) : null;
  const reason = refusal?.column === column.id ? refusal.text : null;
  const labelId = `heading-${column.id}`;
  const descriptionId = `${labelId}-sort`;
  const scopeId = `${labelId}-scope`;
  const describedBy =
    [
      precedence === null ? null : descriptionId,
      appliesTo === null ? null : scopeId,
    ]
      .filter(Boolean)
      .join(" ") || nothing;
  const indicator =
    precedence === null
      ? nothing
      : html`${renderIcon(sortIcon[precedence.direction])}${
          precedence.count > 1
            ? html`<span class="precedence" aria-hidden="true"
                >${precedence.position}</span
              >`
            : nothing
        }`;
  const label = html`<span class="label">${column.header}</span>`;
  const interactive = sortable && (scripted || destination !== null);

  const renderControl = (): TemplateResult => {
    if (sortable && scripted) {
      return html`<button
        type="button"
        id=${labelId}
        class="sort"
        aria-describedby=${describedBy}
        @keydown=${(event: KeyboardEvent) => {
          if (
            (event.key === "Enter" || event.key === " ") &&
            event.shiftKey &&
            event.currentTarget !== null
          ) {
            shifted.add(event.currentTarget);
          }
        }}
        @keyup=${(event: KeyboardEvent) => {
          if (event.key === "Enter" && event.currentTarget !== null) {
            shifted.delete(event.currentTarget);
          }
        }}
        @blur=${(event: FocusEvent) => {
          if (event.currentTarget !== null) {
            shifted.delete(event.currentTarget);
          }
        }}
        @click=${(event: MouseEvent) => {
          const button = event.currentTarget;
          const additive =
            event.shiftKey ||
            (event.detail === 0 && button !== null && shifted.has(button));
          if (button !== null) {
            shifted.delete(button);
          }
          sort.change({ ...change, additive });
        }}
      >${label}${indicator}</button>`;
    }
    if (sortable && destination !== null) {
      return html`<a
        href=${destination}
        id=${labelId}
        class="sort"
        aria-describedby=${describedBy}
        >${label}${indicator}</a
      >`;
    }
    return html`<span id=${labelId} class="label">${column.header}</span
      >${indicator}`;
  };

  return html`<th
    scope="col"
    data-control=${`heading:${column.id}`}
    class=${componentCssClassName}
    aria-labelledby=${labelId}
    aria-sort=${
      primary === column.id && precedence !== null
        ? ariaSort[precedence.direction]
        : nothing
    }
    aria-describedby=${interactive ? nothing : describedBy}
    @focusout=${(event: FocusEvent) => {
      const cell = event.currentTarget as Element;
      // A window that loses the focus leaves nothing.
      if (!cell.ownerDocument.hasFocus()) {
        return;
      }
      if (!cell.contains(event.relatedTarget as Node | null)) {
        sort.dismissRefusal();
      }
    }}
  >${renderControl()}${
    precedence === null
      ? nothing
      : html`<span id=${descriptionId} hidden
          >${messages.sortPrecedence({
            direction: precedence.direction,
            position: precedence.position,
            total: precedence.count,
          })}</span
        >`
  }${
    appliesTo === null
      ? nothing
      : html`<span id=${scopeId} hidden>${appliesTo}</span>`
  }${
    sortable && scripted
      ? html`<span class="sort-reason" popover="manual">${reason}</span>`
      : nothing
  }${
    scripted && menu !== null
      ? renderHeaderMenu(view, heading, menu, labelId)
      : nothing
  }${
    // The handle's place is kept where no width can change yet.
    resizable && (!scripted || held)
      ? html`<span class="handle-slot" aria-hidden="true"></span>`
      : nothing
  }${
    resizable && scripted && !held
      ? renderResizeHandle(view, heading, position, labelId)
      : nothing
  }</th>`;
}
