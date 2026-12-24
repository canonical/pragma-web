import { readPageSelection } from "@canonical/dataviews-core/bindings";
import { html, isServer, nothing, type TemplateResult } from "lit";
import observe from "../../../directives/observe.js";
import type { CardsView } from "./types.js";

/**
 * The checkbox that selects every card on the page: checked when all are
 * selected, mixed when some are. Its scope is the cards displayed, which its
 * label says: it adds and removes exactly those identities and leaves a
 * selection made elsewhere in the collection alone. It follows the selection
 * in its own place, and is disabled until scripts run.
 *
 * @param view - What the cards are drawn from.
 * @returns The checkbox and its label.
 *
 * @experimental Private to the prototype cards, and may change with them.
 */
export default function renderSelectAll({
  scope: { messages, names, provider },
  scopes,
  scripted,
}: CardsView): TemplateResult {
  const { selection } = provider.store;
  // Read as it is asked: what was read before may be of an earlier page.
  const read = () => readPageSelection(selection, scopes.ids.get());
  return html`<div class="select-all">
    <input
      id="select-all"
      type="checkbox"
      class="ds form-checkbox"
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
    /><label for="select-all"
      >${messages.selectAllRows({ noun: names.noun })}</label
    >
  </div>`;
}
