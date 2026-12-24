import type { Applicability } from "@canonical/dataviews-core";
import {
  type RowChannels,
  spellFieldValue,
} from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import type { Renderable } from "../../../types.js";
import type { CardColumn, CardsView } from "./types.js";

/**
 * One column's value on a card, drawn as a table's cell draws it: what the
 * column's cell function draws, a dash where the field does not apply to the
 * record's type, or the field's text.
 *
 * @param view - What the cards are drawn from.
 * @param channels - The record's channels.
 * @param record - The record, as the channels hold it now.
 * @param column - The column.
 * @param applicability - Whether the column's field applies to the record.
 * @returns The value.
 * @throws When no channel observes the column's field.
 *
 * @experimental Private to the prototype cards, and may change with them.
 */
export default function renderFieldValue(
  { scope: { messages, names } }: CardsView,
  channels: RowChannels<object>,
  record: object,
  column: CardColumn,
  applicability: Applicability,
): Renderable {
  const { field } = column;
  const channel = field === undefined ? undefined : channels.fields[field];
  if (field !== undefined && channel === undefined) {
    throw new Error(`no channel observes the field "${field}"`);
  }
  const applies = applicability === "applies";
  const value = channel?.get();
  if (column.cell !== undefined) {
    return column.cell({
      // A value the source wrote where the field does not apply is not shown.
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
    return html`<span class="ds data-views-not-applicable"
      ><span aria-hidden="true">—</span
      ><span class="ds assistive-text">${messages.cellNotApplicable}</span></span
    >`;
  }
  return field === undefined ? nothing : spellFieldValue(field, value, names);
}
