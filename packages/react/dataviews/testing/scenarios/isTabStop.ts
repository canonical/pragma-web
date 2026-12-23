import { isInaccessible } from "@testing-library/dom";
import isDrawn from "./isDrawn.js";
import listRadioGroup from "./listRadioGroup.js";

/** Whether Tab passes a radio over: its group has another stop. */
const isPassedOver = (element: Element): boolean => {
  if (!(element instanceof HTMLInputElement) || element.type !== "radio") {
    return false;
  }
  const group = listRadioGroup(element);
  const stop = group.find(({ checked }) => checked) ?? group.at(0);
  return stop !== undefined && stop !== element;
};

/**
 * Whether Tab stops at an element: it can take the focus and is on the page.
 * A group of radios is one stop: the ticked one, else its first.
 */
export default function isTabStop(element: Element): boolean {
  return (
    element instanceof HTMLElement &&
    element.tabIndex >= 0 &&
    !element.matches(":disabled") &&
    !isPassedOver(element) &&
    isDrawn(element) &&
    !isInaccessible(element)
  );
}
