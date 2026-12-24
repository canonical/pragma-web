import { within } from "storybook/test";

/**
 * Find the pagination bar's summary, which says the rows shown and their
 * total, among whatever else on the page is a status.
 *
 * @param canvas - The story's canvas.
 * @returns The summary's element.
 */
export default function readPaginationSummary(
  canvas: ReturnType<typeof within>,
): HTMLElement {
  return within(
    canvas.getByRole("navigation", { name: "Pagination" }),
  ).getByRole("status");
}
