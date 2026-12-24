import { html, type TemplateResult } from "lit";

const componentCssClassName = "ds filter-options-grid";

/**
 * A grid of filters, one a line: each filter's name in a fixed column on the
 * left, its words beside it, so the words of every filter start on one
 * edge. In a narrow container each name stacks above its words.
 *
 * @param filters - The filters, each drawn by `renderFilterOptions`.
 * @returns The grid.
 */
export default function renderFilterOptionsGrid(
  filters: unknown,
): TemplateResult {
  return html`<div class=${componentCssClassName}>${filters}</div>`;
}
