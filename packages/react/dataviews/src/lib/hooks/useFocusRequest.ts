import type { FocusTarget } from "@canonical/dataviews-core/bindings";
import { useLayoutEffect } from "react";
import { findTabbableBeyond } from "../utils/index.js";
import type { UseFocusRequestProps, UseFocusRequestResult } from "./types.js";
import useDataViewsValue from "./useDataViewsValue.js";

const readFocus = (state: {
  readonly focus: FocusTarget | null;
}): FocusTarget | null => state.focus;

/** Whether focus is in the part, or on nothing a reader could act on. */
const isFocusHere = (part: HTMLElement): boolean => {
  const { activeElement, body } = part.ownerDocument;
  return (
    activeElement === null ||
    activeElement === body ||
    part.contains(activeElement)
  );
};

/** The first of these controls that is in the part and enabled. */
const findControl = (
  part: HTMLElement,
  ids: readonly string[],
): HTMLElement | undefined => {
  // Compared by value: an id made from a field's name can hold any character.
  const controls = [
    part,
    ...part.querySelectorAll<HTMLElement>("[data-control]"),
  ].filter((control) => !control.matches(":disabled"));
  return ids
    .map((id) => controls.find(({ dataset }) => dataset["control"] === id))
    .find((control) => control !== undefined);
};

/** Focus a control; in a text field, typing goes on from the text's end. */
const focusControl = (control: HTMLElement): void => {
  if (control === control.ownerDocument.activeElement) return;
  control.focus();
  if (control instanceof HTMLInputElement && control.selectionStart !== null) {
    control.setSelectionRange(control.value.length, control.value.length);
  }
};

const moveFocus = (part: HTMLElement, target: FocusTarget): void => {
  if (target.kind === "beyond") {
    const beyond = findTabbableBeyond(part, target.direction);
    // With nothing that way, focus leaves for the page.
    if (beyond !== null) beyond.focus();
    else part.querySelector<HTMLElement>(":focus")?.blur();
    return;
  }
  const ids = target.kind === "control" ? [target.id] : target.ids;
  const control = findControl(part, ids);
  if (control !== undefined) focusControl(control);
};

/**
 * Move focus where a machine asks, once its state is drawn, and only while
 * focus is in the part or was lost: a reader who went elsewhere stays there.
 *
 * @note Impure: moves focus in a layout effect.
 */
export default function useFocusRequest(
  ...[part, machine]: UseFocusRequestProps
): UseFocusRequestResult {
  const target = useDataViewsValue(machine.state, { select: readFocus });
  useLayoutEffect(() => {
    if (target === null) return;
    if (part.current !== null && isFocusHere(part.current)) {
      moveFocus(part.current, target);
    }
    machine.focused();
  }, [target, part, machine]);
  return undefined;
}
