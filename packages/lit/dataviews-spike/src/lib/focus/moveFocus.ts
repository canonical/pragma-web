import type { FocusTarget } from "@canonical/dataviews-core/bindings";
import isInside from "./isInside.js";
import listFlat from "./listFlat.js";
import readActiveElement from "./readActiveElement.js";

/** What can take focus, whether or not Tab reaches it. */
const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";

/** An element that hands its focus to a control in its own shadow root. */
const canFocus = (element: Element): element is HTMLElement =>
  element instanceof HTMLElement &&
  !element.matches(":disabled") &&
  (element.matches(FOCUSABLE) || element.shadowRoot?.delegatesFocus === true);

/** The first control that can take focus among those these ids name. */
export const findControl = (
  part: Element,
  ids: readonly string[],
): HTMLElement | undefined => {
  const all = [part, ...listFlat(part)];
  for (const id of ids) {
    for (const holder of all) {
      if (holder.getAttribute("data-control") === id) {
        const control = [holder, ...listFlat(holder)].find(canFocus);
        if (control !== undefined) {
          return control;
        }
      }
    }
  }
  return undefined;
};

/** What Tab reaches next, out of the part. */
const findBeyond = (
  part: Element,
  direction: "forward" | "backward",
): HTMLElement | undefined => {
  const all = [...listFlat(document.body)];
  const first = all.indexOf(part);
  const last = all.findLastIndex((element) => isInside(element, part));
  const isTabStop = (element: Element): element is HTMLElement =>
    canFocus(element) &&
    element.matches(FOCUSABLE) &&
    element.tabIndex >= 0 &&
    element.checkVisibility();
  return direction === "forward"
    ? all.slice(last + 1).find(isTabStop)
    : all.slice(0, first).findLast(isTabStop);
};

/** Focus a control; in a text field, typing goes on from the text's end. */
export const focusControl = (control: HTMLElement): void => {
  if (control === readActiveElement()) {
    return;
  }
  control.focus();
  if (control instanceof HTMLInputElement && control.selectionStart !== null) {
    control.setSelectionRange(control.value.length, control.value.length);
  }
};

/** Move the focus where a machine asks, inside a part or out of it. */
export default function moveFocus(part: Element, target: FocusTarget): void {
  if (target.kind === "beyond") {
    const beyond = findBeyond(part, target.direction);
    const active = readActiveElement();
    if (beyond !== undefined) {
      beyond.focus();
    } else if (active instanceof HTMLElement) {
      active.blur();
    }
    return;
  }
  const control = findControl(
    part,
    target.kind === "control" ? [target.id] : target.ids,
  );
  if (control !== undefined) {
    focusControl(control);
  }
}
