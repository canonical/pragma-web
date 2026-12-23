import { isInaccessible } from "@testing-library/dom";
import findParent from "./findParent.js";

/** Whether an element is content its closed disclosure keeps back. */
const isKeptBack = (element: Element, parent: Element): boolean =>
  parent instanceof HTMLDetailsElement &&
  !parent.open &&
  element.localName !== "summary";

/** Whether an element is a slot whose own content gave way to what it was given. */
const isReplaced = (element: Element): boolean =>
  element instanceof HTMLSlotElement && element.assignedNodes().length > 0;

/**
 * Whether the places an element stands in are drawn, all the way out: no
 * closed disclosure holds it, its host gives it a slot, it is no fallback of
 * a slot that was given something, and no host is hidden. Whether its own
 * tree hides it is the queries' to say: they read no further than a shadow
 * root.
 */
export default function isDrawn(element: Element): boolean {
  const parent = findParent(element);
  if (parent === null) return true;
  const isUnslotted =
    element.parentElement === parent &&
    (parent.shadowRoot !== null || isReplaced(parent));
  const isOtherTree = element.getRootNode() !== parent.getRootNode();
  return (
    !isKeptBack(element, parent) &&
    !isUnslotted &&
    !(isOtherTree && isInaccessible(parent)) &&
    isDrawn(parent)
  );
}
