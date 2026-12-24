import { readPageSelection } from "@canonical/dataviews-core/bindings";
import { html, isServer, nothing, type TemplateResult } from "lit";
import observe from "../../../directives/observe.js";
import type { TableView } from "./types.js";

const componentCssClassName = "ds data-table-select-all-cell";

/**
 * The header's checkbox over the rows on the page: checked when all are
 * selected, mixed when some are. It follows the selection in its own place,
 * so selecting a row draws no row again. Disabled until scripts run.
 *
 * @param view - What the table is drawn from.
 * @returns The header cell.
 */
export default function renderSelectAllCell({
  scope: { messages, names, provider },
  scopes,
  scripted,
}: TableView): TemplateResult {
  const { selection } = provider.store;
  // Read as it is asked: what was read before may be of an earlier page.
  const read = () => readPageSelection(selection, scopes.ids.get());
  return html`<th scope="col" class=${componentCssClassName} data-reserved>
    <input
      type="checkbox"
      class="ds form-checkbox"
      aria-label=${messages.selectAllRows({ noun: names.noun })}
      ?disabled=${!scripted}
      .checked=${
        isServer
          ? read().checked || nothing
          : observe(selection.state, () => read().checked)
      }
      .indeterminate=${
        isServer ? nothing : observe(selection.state, () => read().mixed)
      }
      @change=${(event: Event) => {
        read().toggle();
        (event.target as HTMLInputElement).checked = read().checked;
      }}
    />
  </th>`;
}
