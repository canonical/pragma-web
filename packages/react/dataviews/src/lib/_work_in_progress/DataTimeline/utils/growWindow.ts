import type { ResultWindow } from "@canonical/dataviews-core";

/**
 * The window one step past the rows on screen, from the collection's first
 * event, so the events already shown stay in place on a source that reaches
 * its pages by number or by token alike.
 *
 * @param window - The window on screen.
 * @param step - How many more events to ask for.
 * @returns The grown window.
 */
export default function growWindow(
  window: ResultWindow,
  step: number,
): ResultWindow {
  return {
    ...window,
    page: 1,
    size: window.page * window.size + step,
    cursor: null,
  };
}
