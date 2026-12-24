import type {
  DataViewsMessages,
  SelectionGroup,
} from "@canonical/dataviews-core";
import type { RowChannels } from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import { observe } from "../../../../index.js";

/** What one record's item is drawn from. */
type RecordItem = {
  /** The row's channels, from the list's row scopes. */
  readonly channels: RowChannels<object>;
  /** The store's selection, which the checkbox toggles. */
  readonly selection: SelectionGroup;
  /** The text the record is listed as, and its checkbox named by. */
  readonly nameRecord: (record: never) => string;
  /** Draw the record's checkbox. */
  readonly selectable: boolean;
  /** The words the checkbox is named in. */
  readonly messages: DataViewsMessages;
};

/**
 * One record of the list, with its checkbox when the list is selectable. Each
 * place follows its row's own channel: a change to the record, or to whether
 * it is selected, writes that place and draws nothing else.
 *
 * A template and not an element: only an `li` may stand in a `ul`.
 *
 * @param item - The row, and how it is named and selected.
 * @returns The list item.
 *
 * @experimental Pre-release: a tutorial example, not exported from the
 * package.
 */
export default function renderRecordItem({
  channels,
  selection,
  nameRecord,
  selectable,
  messages,
}: RecordItem): TemplateResult {
  const readName = (record: object): string => nameRecord(record as never);
  const toggle = ({ target }: Event): void => {
    selection.toggle(channels.id);
    // The browser has moved the checkbox already: it shows what is held.
    (target as HTMLInputElement).checked = channels.selected.get();
  };
  return html`<li>${
    selectable
      ? html`<input
          type="checkbox"
          aria-label=${observe(channels.record, (record) =>
            messages.selectRow(readName(record)),
          )}
          .checked=${observe(channels.selected)}
          @change=${toggle}
        />`
      : nothing
  }${observe(channels.record, readName)}</li>`;
}
