import type { FiltersControl } from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import renderFilterAction from "./renderFilterAction.js";

const componentCssClassName = "ds data-views-filters-further-conjuncts";
const conjunctCssClassName = "ds data-views-filters-further-conjunct";

/**
 * The conjuncts at a filter's address beyond the one its control edits, a
 * read-only row each: what a GET form submits for it, and a Clear that
 * removes it alone.
 *
 * @param props - The conjuncts, what a Clear runs, and whether scripts run.
 * @returns The list.
 */
export default function renderFurtherConjuncts({
  conjuncts,
  scripted,
  onChoose,
}: {
  readonly conjuncts: FiltersControl["further"];
  readonly scripted: boolean;
  readonly onChoose: (id: string) => void;
}): TemplateResult {
  return html`<ul class=${componentCssClassName}>
    ${repeat(
      conjuncts,
      ({ id }) => id,
      ({ label, name, values, clear }) =>
        html`<li class=${conjunctCssClassName}>
          <span class="conjunct">${label}</span>${
            name === null
              ? nothing
              : values.map(
                  (value) =>
                    html`<input type="hidden" name=${name} value=${value} />`,
                )
          }${renderFilterAction({
            action: clear,
            className: "clear",
            scripted,
            onChoose,
          })}
        </li>`,
    )}
  </ul>`;
}
