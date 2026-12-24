import type { FiltersState } from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import renderFilterAction from "./renderFilterAction.js";
import spellId from "./spellId.js";

const componentCssClassName = "ds data-views-filters-link-refusals";

/**
 * What a followed link asked for and did not get, each with its reason and,
 * where it holds the query back, its Clear. The list is named by its label.
 *
 * @param props - The refusals, the list's name, and what a Clear runs.
 * @returns The list under its label.
 */
export default function renderLinkRefusals({
  refusals,
  label,
  prefix,
  scripted,
  onChoose,
}: {
  readonly refusals: FiltersState["refusals"];
  readonly label: string;
  readonly prefix: string;
  readonly scripted: boolean;
  readonly onChoose: (id: string) => void;
}): TemplateResult {
  const labelId = spellId(prefix, "refusals");
  return html`<div class=${componentCssClassName}>
    <p id=${labelId} class="label">${label}</p>
    <ul class="list" aria-labelledby=${labelId}>
      ${repeat(
        refusals,
        ({ id }) => id,
        ({ text, clear }) =>
          html`<li
            ><span class="reason">${text}</span>${
              clear === null
                ? nothing
                : renderFilterAction({
                    action: clear,
                    className: "clear",
                    scripted,
                    onChoose,
                  })
            }</li
          >`,
      )}
    </ul>
  </div>`;
}
