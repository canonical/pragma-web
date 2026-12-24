import type { Applicability } from "@canonical/dataviews-core";
import {
  type RowChannels,
  spellFieldValue,
} from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import type { Renderable } from "../../../types.js";
import type { HeadedColumn, TableView } from "./types.js";

const componentCssClassName = "ds data-table-body-cell";

/** Where a field does not apply: a dash for the eye, and its words. */
const renderNotApplicable = (words: string): TemplateResult =>
  html`<span class="ds data-views-not-applicable"
    ><span aria-hidden="true">—</span
    ><span class="ds assistive-text">${words}</span></span
  >`;

/**
 * One cell of a row: what the column's cell function draws, or else the
 * field's value as text. A column that heads the rows draws a row header.
 *
 * @param view - What the table is drawn from.
 * @param channels - The row's channels.
 * @param record - The row's record, as the channels hold it now.
 * @param column - The column.
 * @param applicability - Whether the column's field applies to the record.
 * @param headerId - The id the cell takes where it heads the row.
 * @returns The cell.
 * @throws When no channel observes the column's field.
 */
export default function renderBodyCell(
  { scope: { messages, names } }: TableView,
  channels: RowChannels<object>,
  record: object,
  column: HeadedColumn,
  applicability: Applicability,
  headerId: string,
): TemplateResult {
  const { field } = column;
  const channel = field === undefined ? undefined : channels.fields[field];
  if (field !== undefined && channel === undefined) {
    throw new Error(`no channel observes the field "${field}"`);
  }
  const applies = applicability === "applies";
  const value = channel?.get();
  const draw = (): Renderable => {
    if (column.cell !== undefined) {
      return column.cell({
        value: applies ? value : undefined,
        // An element knows no record type: the column's own function was
        // checked against its collection where `createColumns` was called.
        record: record as never,
        applicability,
        selected: channels.selected,
        rowId: channels.id,
        columnId: column.id,
      });
    }
    if (!applies) {
      return renderNotApplicable(messages.cellNotApplicable);
    }
    return field === undefined ? nothing : spellFieldValue(field, value, names);
  };
  return column.rowHeader === true
    ? html`<th
        scope="row"
        id=${headerId}
        class=${`${componentCssClassName} row-header`}
        >${draw()}</th
      >`
    : html`<td class=${componentCssClassName}>${draw()}</td>`;
}
