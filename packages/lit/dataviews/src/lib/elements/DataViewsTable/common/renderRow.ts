import {
  readApplicability,
  readRowName,
  spellFieldValue,
} from "@canonical/dataviews-core/bindings";
import { html, isServer, nothing, type TemplateResult } from "lit";
import { guard } from "lit/directives/guard.js";
import observe from "../../../directives/observe.js";
import renderBodyCell from "./renderBodyCell.js";
import type { HeadedColumn, TableView } from "./types.js";

const componentCssClassName = "ds data-table-row";

/** The field a column is known by: its own, else its id. */
const readFieldName = ({ field, id }: HeadedColumn): string => field ?? id;

/**
 * One record's row: its selection cell where rows are selected, and a cell
 * for each shown column. It is named by the application's own label, else by
 * its row header, and says whether it is selected once scripts run. The row
 * is drawn again only when its record, the columns or the words change: its
 * selection is followed in place.
 *
 * @param view - What the table is drawn from.
 * @param rowId - The record's identity.
 * @param position - The row's place among the entries, which its ids carry.
 * @param placement - Where a table that leaves rows out places this one:
 * the row says its place among them all, and keeps the space of the rows
 * left out right before it as its margin.
 * @returns The row.
 */
export default function renderRow(
  view: TableView,
  rowId: string,
  position: number,
  placement?: { readonly gap: number },
): unknown {
  const { getRowLabel, scope, scopes, scripted, selectable } = view;
  const { shown } = view.controls.state.get();
  const gap = placement?.gap ?? 0;
  const isPlaced = placement !== undefined;
  const channels = scopes.readRow(rowId);
  const record = channels.record.get();
  const draw = (): TemplateResult => {
    const { messages, names, provider } = scope;
    const header = shown.find((column) => column.rowHeader === true);
    const headerId = `row-${position}`;
    const applies = (column: HeadedColumn) =>
      column.field === undefined
        ? "applies"
        : readApplicability(provider, column.field, record);
    const { name, fromHeader } = readRowName({
      id: rowId,
      // An element knows no record type: see `getRowLabel`.
      label: getRowLabel?.(record as never, rowId) ?? null,
      header:
        header === undefined ||
        readApplicability(provider, readFieldName(header), record) !== "applies"
          ? null
          : spellFieldValue(
              readFieldName(header),
              channels.fields[readFieldName(header)]?.get(),
              names,
            ),
      drawsHeader: header?.cell !== undefined,
    });
    return html`<tr
      class=${componentCssClassName}
      aria-selected=${
        selectable && scripted ? observe(channels.selected, String) : nothing
      }
      aria-rowindex=${placement === undefined ? nothing : position}
      aria-labelledby=${fromHeader ? headerId : nothing}
      aria-label=${header === undefined || fromHeader ? nothing : name}
      style=${gap === 0 ? nothing : `margin-block-start: ${gap}px`}
    >${
      selectable
        ? html`<td class="ds data-table-selection-cell">
            <input
              type="checkbox"
              class="ds form-checkbox"
              aria-label=${messages.selectRow(name)}
              ?disabled=${!scripted}
              .checked=${
                isServer
                  ? channels.selected.get() || nothing
                  : observe(channels.selected)
              }
              @change=${(event: Event) => {
                provider.store.selection.toggle(rowId);
                (event.target as HTMLInputElement).checked =
                  channels.selected.get();
              }}
            />
          </td>`
        : nothing
    }${shown.map((column) =>
      renderBodyCell(view, channels, record, column, applies(column), headerId),
    )}</tr>`;
  };
  return guard(
    [
      record,
      shown,
      scope,
      scopes,
      scripted,
      selectable,
      getRowLabel,
      position,
      isPlaced,
      gap,
    ],
    draw,
  );
}
