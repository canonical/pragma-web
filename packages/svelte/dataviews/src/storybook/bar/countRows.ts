import { within } from "storybook/test";

/**
 * Count the table's record rows: every row but the header's.
 *
 * @param canvasElement - The story's canvas.
 * @returns The number of record rows.
 */
export default function countRows(canvasElement: HTMLElement): number {
  return within(canvasElement).getAllByRole("row").length - 1;
}
