/**
 * Find the pagination's summary in a story's canvas, in the pagination's own
 * shadow root: a page that also draws filters with counts, or a status, has
 * other status regions. Story-only.
 *
 * @param canvasElement - The story's canvas.
 * @returns The summary.
 * @throws When the canvas draws no pagination, or one that has not drawn yet.
 */
export default function readPaginationSummary(
  canvasElement: HTMLElement,
): HTMLElement {
  const summary = canvasElement
    .querySelector("ds-data-views-pagination")
    ?.shadowRoot?.querySelector<HTMLElement>('[role="status"]');
  if (summary == null) {
    throw new Error("the canvas draws no pagination summary");
  }
  return summary;
}
