import type { FocusTarget } from "../machine/index.js";
import { TABBABLE } from "./constants.js";
import isReachable from "./isReachable.js";
import listFlat from "./listFlat.js";

type Direction = Extract<FocusTarget, { readonly kind: "beyond" }>["direction"];

const isRadio = (element: Element): element is HTMLInputElement =>
  element.matches('input[type="radio"]');

/** Whether Tab passes a radio over, for the checked one of its group. */
const isPassedOver = (element: Element, page: readonly Element[]): boolean =>
  isRadio(element) &&
  element.name !== "" &&
  !element.checked &&
  page.some(
    (other) =>
      isRadio(other) &&
      other.checked &&
      !other.matches(":disabled") &&
      other.name === element.name &&
      other.form === element.form &&
      other.getRootNode() === element.getRootNode(),
  );

/**
 * The element Tab or Shift+Tab reaches next after leaving a part's toolbar,
 * or the part where it has none: one of the part's own beside the toolbar,
 * such as a clear control, or one past the part. A group of radios is one
 * stop: the checked one, or where none is, the first the way focus goes.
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
  const isTabStop = (element: Element): element is HTMLElement =>
    element.matches(TABBABLE) &&
    element.getClientRects().length > 0 &&
    isReachable(element, part.ownerDocument.body) &&
    !isPassedOver(element, page);
  return direction === "forward"
    ? page.slice(end).find(isTabStop)
    : page.slice(0, start).findLast(isTabStop);
}
