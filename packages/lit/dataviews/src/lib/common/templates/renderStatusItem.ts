import type { DisplayStatus } from "@canonical/dataviews-core";
import { DISPLAY_STATUS_PHASES } from "@canonical/dataviews-core/bindings";
import { html, type TemplateResult } from "lit";

/**
 * The status of a renderer that is no table: why there is nothing to draw or,
 * above what is kept in view, what stands over it. A status that ends a wait
 * is in a status region, so it is said as it arrives; one that only passes is
 * silent, as the table's status row is.
 *
 * @param status - The status, as the core decided it.
 * @param content - What says it: the part's words, or the application's own.
 * @returns The item.
 *
 * @experimental Drawn only by the prototype cards and chart, which no entry of
 * the package exports: it may change, or be withdrawn with them.
 */
export default function renderStatusItem(
  status: DisplayStatus,
  content: unknown,
): TemplateResult {
  return html`<div class="status" data-status=${status.status}>${
    DISPLAY_STATUS_PHASES[status.status] === "terminal"
      ? html`<span role="status">${content}</span>`
      : content
  }</div>`;
}
