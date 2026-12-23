import findFlatParent from "./findFlatParent.js";

/** Whether a shadow root, or a slot's own content, is drawn in its place. */
const isReplaced = ({ assignedSlot, parentElement }: Element): boolean =>
  assignedSlot === null &&
  parentElement !== null &&
  (parentElement.shadowRoot !== null ||
    (parentElement instanceof HTMLSlotElement &&
      parentElement.assignedNodes().length > 0));

/** Whether a closed `details` folds an element away: all but its summary. */
const isFolded = (element: Element): boolean =>
  element.parentElement?.matches("details:not([open])") === true &&
  element !== element.parentElement.querySelector(":scope > summary");

/**
 * Whether Tab can reach what a part holds: nothing up to the part hides it,
 * makes it inert or folds it away, and it is drawn where it stands. Whether
 * the element itself takes focus is `TABBABLE`'s to say.
 *
 * @note Impure: reads the document's elements.
 */
export default function isReachable(element: Element, part: Element): boolean {
  for (
    let at: Element | null = element;
    at !== null && at !== part;
    at = findFlatParent(at)
  ) {
    if (at.matches("[hidden], [inert]") || isFolded(at) || isReplaced(at)) {
      return false;
    }
  }
  return true;
}
