import { fireEvent, isInaccessible } from "@testing-library/dom";
import findFocused from "./findFocused.js";
import findParent from "./findParent.js";
import isDrawn from "./isDrawn.js";
import keepPage from "./keepPage.js";
import type { Flush } from "./types.js";

/** The nearest element a mouse can focus, from one outwards. */
const findFocusable = (element: Element | null): HTMLElement | null =>
  element === null ||
  (element instanceof HTMLElement &&
    (element.tabIndex >= 0 || element.hasAttribute("tabindex")) &&
    !element.matches(":disabled"))
    ? element
    : findFocusable(findParent(element));

/** Take the focus off whatever has it. */
const blurFocused = (): void => {
  const focused = findFocused();
  if (focused instanceof HTMLElement) focused.blur();
};

/** Move the focus to what a press lands on, or off everything. */
const moveFocus = (element: HTMLElement): void => {
  const target = findFocusable(element);
  if (target === null) blurFocused();
  else target.focus();
};

/**
 * Press an element with the mouse, as a browser reports it: the pointer's
 * events, then the mouse's, the focus moving on the way down unless the page
 * keeps it, and the click. A disabled control hears the pointer alone and
 * still takes the focus off the last one; a control the press itself took
 * off the page or hid is not clicked.
 *
 * @throws Where the press would leave the page.
 * @note Impure: dispatches the events and moves the focus.
 */
export default function pressElement(element: HTMLElement, flush: Flush): void {
  flush(() => fireEvent.pointerDown(element));
  if (element.matches(":disabled")) {
    flush(() => moveFocus(element));
    flush(() => fireEvent.pointerUp(element));
    return;
  }
  let isFocusKept = false;
  flush(() => {
    isFocusKept = !fireEvent.mouseDown(element);
  });
  if (!isFocusKept) flush(() => moveFocus(element));
  flush(() => fireEvent.pointerUp(element));
  flush(() => fireEvent.mouseUp(element));
  if (!element.isConnected || !isDrawn(element) || isInaccessible(element)) {
    return;
  }
  // Counted as a mouse's: a click a key makes counts none.
  keepPage(element, () => flush(() => fireEvent.click(element, { detail: 1 })));
}
