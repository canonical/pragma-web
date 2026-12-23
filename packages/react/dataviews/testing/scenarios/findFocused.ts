import { isInaccessible } from "@testing-library/dom";

/**
 * The element with the focus, inside whatever shadow roots hold it. One that
 * was disabled or hidden since has lost it to the page, as in a browser:
 * jsdom leaves it there. The page's body where nothing has it.
 */
export default function findFocused(): HTMLElement {
  let at = document.activeElement;
  while (at?.shadowRoot?.activeElement) {
    at = at.shadowRoot.activeElement;
  }
  return !(at instanceof HTMLElement) ||
    at.matches(":disabled") ||
    isInaccessible(at)
    ? document.body
    : at;
}
