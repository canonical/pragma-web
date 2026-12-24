import type { Applicability } from "@canonical/dataviews-core";
import {
  readApplicability,
  readRowName,
  spellFieldValue,
} from "@canonical/dataviews-core/bindings";
import { html, isServer, nothing, type TemplateResult } from "lit";
import { guard } from "lit/directives/guard.js";
import observe from "../../../directives/observe.js";
import renderFieldValue from "./renderFieldValue.js";
import type { CardColumn, CardsView } from "./types.js";

const componentCssClassName = "ds card data-card";

/**
 * One record as a card, an item of the cards' list: its title heads it and
 * names it, beside the record's checkbox, and the other columns are listed
 * beneath, each under its heading. It is named by the application's own
 * label, else by the title it shows, else by the record's identity. The card
 * is drawn again only when its record, the columns or the words change: its
 * selection is followed in place.
 *
 * @param view - What the cards are drawn from.
 * @param rowId - The record's identity.
 * @param position - The card's place among the entries, which its id carries.
 * @returns The card.
 * @throws When no channel observes the title's field.
 *
 * @experimental Private to the prototype cards, and may change with them.
 */
export default function renderCard(
  view: CardsView,
  rowId: string,
  position: number,
): unknown {
  const { details, getRowLabel, scope, scopes, scripted, selectable, title } =
    view;
  const channels = scopes.readRow(rowId);
  const record = channels.record.get();
  const draw = (): TemplateResult => {
    const { messages, names, provider } = scope;
    const titleId = `card-${position}-title`;
    const applies = ({ field }: CardColumn): Applicability =>
      field === undefined
        ? "applies"
        : readApplicability(provider, field, record);
    /** The title's text, where its field applies to the record. */
    const readTitleText = (): string | null => {
      const { field } = title;
      if (field === undefined || applies(title) !== "applies") {
        return null;
      }
      const channel = channels.fields[field];
      if (channel === undefined) {
        throw new Error(`no channel observes the field "${field}"`);
      }
      return spellFieldValue(field, channel.get(), names);
    };
    const { name, fromHeader } = readRowName({
      id: rowId,
      // An element knows no record type: see `getRowLabel`.
      label: getRowLabel?.(record as never, rowId) ?? null,
      header: readTitleText(),
      drawsHeader: title.cell !== undefined,
    });
    const value = (column: CardColumn) =>
      renderFieldValue(view, channels, record, column, applies(column));
    return html`<div
      class=${componentCssClassName}
      role="listitem"
      aria-labelledby=${fromHeader ? titleId : nothing}
      aria-label=${fromHeader ? nothing : name}
    >
      <div class="ds card-header header">${
        selectable
          ? html`<input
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
            />`
          : nothing
      }<span id=${titleId} class="title">${value(title)}</span></div>
      ${
        details.length === 0
          ? nothing
          : html`<div class="ds card-content content">
              <dl class="fields">${details.map(
                (column) =>
                  html`<div class="field">
                    <dt>${
                      column.header ??
                      names.readFieldLabel(column.field ?? column.id)
                    }</dt>
                    <dd>${value(column)}</dd>
                  </div>`,
              )}</dl>
            </div>`
      }
    </div>`;
  };
  return guard(
    [
      record,
      title,
      details,
      scope,
      scopes,
      scripted,
      selectable,
      getRowLabel,
      position,
    ],
    draw,
  );
}
