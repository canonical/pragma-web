import type { FocusTarget } from "../machine/index.js";
import { FOCUSABLE } from "./constants.js";
import listFlat from "./listFlat.js";

type Direction = Extract<FocusTarget, { readonly kind: "beyond" }>["direction"];

const isTabStop = (element: Element): element is HTMLElement =>
  element.matches(FOCUSABLE) &&
  (element as HTMLElement).tabIndex >= 0 &&
  !element.matches(":disabled") &&
  element.getClientRects().length > 0;

/**
 * The element Tab or Shift+Tab reaches next after leaving a part's toolbar,
 * or the part where it has none: one of the part's own beside the toolbar,
 * such as a clear control, or one past the part.
 *
 * @note Impure: reads the document's elements and their layout.
 *
 * @param part - The part's element.
 * @param direction - Which way focus leaves.
 * @returns The element to focus, or undefined where there is none.
 */
export default function findTabStopBeyond(
  part: Element,
  direction: Direction,
): HTMLElement | undefined {
  const toolbar =
    [...listFlat(part)].find((element) =>
      element.matches('[role="toolbar"]'),
    ) ?? part;
  const page = [...listFlat(part.ownerDocument.body)];
  const start = page.indexOf(toolbar);
  // What is inside the toolbar is listed right after it.
  const end = start + 1 + [...listFlat(toolbar)].length;
  return direction === "forward"
    ? page.slice(end).find(isTabStop)
    : page.slice(0, start).findLast(isTabStop);
}
