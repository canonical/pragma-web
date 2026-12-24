import { html, nothing, type TemplateResult } from "lit";
import renderBadge from "./renderBadge.js";

const componentCssClassName = "ds data-views-query-bar-summary-button";

/**
 * The narrow bar's summary of its filters, "Filters" with a badge counting
 * those that apply, which opens the sheet: a native button whose invoker
 * command shows the sheet's dialog modally, so it works from the first
 * paint, before scripts run. Its name carries the count the badge shows,
 * "Filters, 2 applied", in one hidden span.
 *
 * @param props - The sheet's id, the count, the words, and what a press does.
 * @returns The button.
 */
export default function renderSummaryButton({
  sheetId,
  applied,
  label,
  appliedLabel,
  onClick,
}: {
  readonly sheetId: string;
  readonly applied: number;
  readonly label: string;
  /** The count in words, such as "2 applied". */
  readonly appliedLabel: string;
  readonly onClick: (event: MouseEvent) => void;
}): TemplateResult {
  return html`<button
    type="button"
    class=${`ds button secondary ${componentCssClassName} summary`}
    commandfor=${sheetId}
    command="show-modal"
    @click=${onClick}
    ><span class="label"
      >${
        // While filters apply, one hidden span carries the whole name, so
        // no browser spaces its comma apart.
        applied > 0 ? html`<span aria-hidden="true">${label}</span>` : label
      }${
        applied > 0
          ? html`<span class="assistive">${label}, ${appliedLabel}</span
              >${renderBadge(applied, appliedLabel)}`
          : nothing
      }</span
    ></button
  >`;
}
