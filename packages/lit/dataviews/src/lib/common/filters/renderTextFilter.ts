import type { TextFilterOperator } from "@canonical/dataviews-core";
import { html, nothing, type TemplateResult } from "lit";
import renderFlag from "../templates/renderFlag.js";
import renderFeedback from "./renderFeedback.js";
import renderFilterInput from "./renderFilterInput.js";
import spellId from "./spellId.js";
import type { FilterControlProps } from "./types.js";

const componentCssClassName = "ds data-views-filters-text";

/** How a text matches: a select of the operators the source offers. */
const renderMatch = ({
  control: { match },
  filters,
}: FilterControlProps<"text">): TemplateResult | typeof nothing =>
  match === null
    ? nothing
    : html`<select
        class="operator"
        data-control=${match.id}
        aria-label=${match.label}
        @change=${({ target }: Event) =>
          filters.match(
            match.id,
            (target as HTMLSelectElement).value as TextFilterOperator,
          )}
      >
        ${match.options.map(
          ({ operator, label, disabled }) =>
            html`<option
              value=${operator}
              ?disabled=${disabled}
              .selected=${renderFlag(operator === match.current)}
            >${label}</option>`,
        )}
      </select>`;

/**
 * One text filter: the text a field must match, a select of how it matches,
 * a Clear, and why what is typed does not apply.
 *
 * @param props - The control, and what it runs.
 * @returns The filter.
 */
export default function renderTextFilter(
  props: FilterControlProps<"text">,
): TemplateResult {
  const { control, prefix } = props;
  const feedbackId = spellId(prefix, control.id, "feedback");
  return html`<div class=${componentCssClassName}>
    ${renderFilterInput(
      props,
      control.message === null ? [] : [feedbackId],
      renderMatch(props),
    )}
    ${renderFeedback(feedbackId, control.message)}
  </div>`;
}
