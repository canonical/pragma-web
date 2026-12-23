import { TABBABLE, TABBABLE_ATTRIBUTES } from "./constants.js";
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

/** Whether Tab reaches a match drawn in a part, judged within the part. */
const isReachable = (match: Element, part: Element): boolean => {
  for (
    let at: Element | null = match;
    at !== null && at !== part;
    at = findFlatParent(at)
  ) {
    if (at.matches("[hidden], [inert]") || isFolded(at) || isReplaced(at)) {
      return false;
    }
  }
  return true;
};

/** Whether Tab reaches anything in a root of a part, or in the roots in it. */
const hasTabStop = (root: Element | ShadowRoot, part: Element): boolean => {
  // The first match settles most tables, without a list of the rest.
  const first = root.querySelector(TABBABLE);
  if (first !== null) {
    if (isReachable(first, part)) return true;
    for (const match of root.querySelectorAll(TABBABLE)) {
      if (isReachable(match, part)) return true;
    }
  }
  // Read in place: a large table has many elements, and hardly any host.
  for (const { shadowRoot } of root.querySelectorAll("*")) {
    if (shadowRoot !== null && hasTabStop(shadowRoot, part)) return true;
  }
  return false;
};

/**
 * Tell whether Tab reaches anything inside a part, now and at each change of
 * its markup. A part that scrolls, as a table does, must itself be a tab stop
 * where nothing in it is, or the keyboard cannot scroll it.
 *
 * Before scripts run only links are tab stops: then a table has one where its
 * ordering's state is `linked` and a heading sorts or it has settings.
 *
 * @note Impure: observes the part until stopped. A change inside a shadow
 * root in it is read only with the next one outside.
 *
 * @param part - The part's element.
 * @param tell - Called at once, and after each change.
 * @returns What stops it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function watchTabStops(
  part: Element,
  tell: (hasTabStop: boolean) => void,
): () => void {
  const measure = (): void => tell(hasTabStop(part, part));
  measure();
  const observer = new MutationObserver(measure);
  observer.observe(part, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [...TABBABLE_ATTRIBUTES],
  });
  return () => observer.disconnect();
}
