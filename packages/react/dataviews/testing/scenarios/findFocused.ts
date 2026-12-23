import { isInaccessible } from "@testing-library/dom";

/**
 * The element with the focus, inside whatever shadow roots hold it. One that
 * was disabled or hidden since has lost it to the page, as in a browser:
 * jsdom leaves it there.
 */
export default function findFocused(): Element | null {
  let at = document.activeElement;
  while (at?.shadowRoot?.activeElement) {
    at = at.shadowRoot.activeElement;
  }
  return at?.matches(":disabled") || (at !== null && isInaccessible(at))
    ? document.body
    : at;
}
