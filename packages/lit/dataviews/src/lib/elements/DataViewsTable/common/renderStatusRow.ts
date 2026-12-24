import type { DisplayStatus } from "@canonical/dataviews-core";
import {
  DISPLAY_STATUS_PHASES,
  describeStatus,
} from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import type { TableView } from "./types.js";

const componentCssClassName = "ds data-table-status-row";

/**
 * The row that says why there are no records, or what stands over them: one
 * cell across every track. A status that ends a wait is in a status region,
 * so it is said as it arrives; one that only passes is not.
 *
 * @param view - What the table is drawn from.
 * @param status - The status shown.
 * @param position - Its place among every entry, which a table that leaves
 * rows out says of each row it draws.
 * @returns The row.
 */
export default function renderStatusRow(
  { renderStatus, scope: { messages, names }, span }: TableView,
  status: DisplayStatus,
  position?: number,
): TemplateResult {
  const content =
    renderStatus === undefined
      ? describeStatus(status, messages, names)
      : renderStatus(status);
  return html`<tr
    class=${componentCssClassName}
    data-status=${status.status}
    aria-rowindex=${position ?? nothing}
  >
    <td class="cell" colspan=${span}>${
      DISPLAY_STATUS_PHASES[status.status] === "terminal"
        ? html`<span role="status">${content}</span>`
        : content
    }</td>
  </tr>`;
}
