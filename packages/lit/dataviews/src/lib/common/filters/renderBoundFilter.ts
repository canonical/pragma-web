import { html, nothing, type TemplateResult } from "lit";
import renderFeedback from "./renderFeedback.js";
import renderFilterInput from "./renderFilterInput.js";
import spellId from "./spellId.js";
import type { FilterControlProps } from "./types.js";

const componentCssClassName = "ds data-views-filters-bound";

/**
 * One bound of a number or date field: a native input carrying the schema's
 * limits, the least or greatest value a record holds as a hint, a Clear, and
 * why what is typed does not apply.
 *
 * @param props - The control, and what it runs.
 * @returns The filter.
 */
export default function renderBoundFilter(
  props: FilterControlProps<"number" | "date">,
): TemplateResult {
  const { control, prefix } = props;
  const { hint, message } = control;
  const feedbackId = spellId(prefix, control.id, "feedback");
  const hintId = spellId(prefix, control.id, "hint");
  return html`<div class=${componentCssClassName}>
    ${renderFilterInput(props, [
      ...(hint === null ? [] : [hintId]),
      ...(message === null ? [] : [feedbackId]),
    ])}${
      hint === null ? nothing : html`<p id=${hintId} class="hint">${hint}</p>`
    }
    ${renderFeedback(feedbackId, message)}
  </div>`;
}
