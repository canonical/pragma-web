import { within } from "storybook/test";
import type queryDeep from "../queryDeep.js";

/**
 * The pagination bar's result summary in a story's canvas. Found inside the
 * bar's navigation, since the filters hold status regions of their own.
 * Story-only.
 *
 * @param canvas - The story's canvas, through every shadow root.
 * @returns The summary.
 */
export default function readPaginationSummary(
  canvas: ReturnType<typeof queryDeep>,
): HTMLElement {
  return within(
    canvas.getByRole("navigation", { name: "Pagination" }),
  ).getByRole("status");
}
