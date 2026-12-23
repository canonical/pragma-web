import findFocused from "./findFocused.js";
import isTabStop from "./isTabStop.js";
import readFlatText from "./readFlatText.js";

/** An ARIA state that is true, false or a word; undefined where unsaid. */
const readToken = (element: Element, name: string) => {
  const token = element.getAttribute(`aria-${name}`);
  return token === "true" || token === "false"
    ? token === "true"
    : (token ?? undefined);
};

/** An ARIA number; undefined where unsaid. */
const readNumber = (element: Element, name: string): number | undefined => {
  const value = element.getAttribute(`aria-${name}`);
  return value === null ? undefined : Number(value);
};

/** What a native control holds: its text, its choice, whether it is ticked. */
const readNativeStates = (
  element: HTMLElement,
): Readonly<Record<string, unknown>> => {
  if (element instanceof HTMLSelectElement) {
    const options = Array.from(element.options, ({ text }) => text);
    return { value: options[element.selectedIndex], options };
  }
  if (!(element instanceof HTMLInputElement)) {
    return element instanceof HTMLDialogElement ? { open: element.open } : {};
  }
  return element.type === "checkbox" || element.type === "radio"
    ? { checked: element.indeterminate ? "mixed" : element.checked }
    : { value: element.value, readonly: element.readOnly };
};

/** The states of a control, native ones and those ARIA says. */
export default function readStates(
  element: HTMLElement,
): Readonly<Record<string, unknown>> {
  return {
    disabled:
      element.matches(":disabled") || readToken(element, "disabled") === true,
    expanded: readToken(element, "expanded"),
    pressed: readToken(element, "pressed"),
    current: readToken(element, "current"),
    selected: readToken(element, "selected"),
    invalid: readToken(element, "invalid"),
    busy: readToken(element, "busy"),
    sort: readToken(element, "sort"),
    valueMin: readNumber(element, "valuemin"),
    valueMax: readNumber(element, "valuemax"),
    valueText: readToken(element, "valuetext"),
    href: element.getAttribute("href") ?? undefined,
    tabStop: isTabStop(element),
    focused: element === findFocused(),
    text: readFlatText(element),
    ...readNativeStates(element),
  };
}
