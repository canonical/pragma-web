import type { FocusTarget } from "@canonical/dataviews-core/bindings";
import { useLayoutEffect } from "react";
import { findTabbableBeyond } from "../utils/index.js";
import type { UseFocusRequestProps, UseFocusRequestResult } from "./types.js";
import useDataViewsValue from "./useDataViewsValue.js";

const readFocus = (state: {
  readonly focus: FocusTarget | null;
}): FocusTarget | null => state.focus;

/** What can take focus, whether or not Tab reaches it. */
const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";

/** Whether focus is on nothing a reader could act on. */
const isFocusLost = ({ activeElement, body }: Document): boolean =>
  activeElement === null || activeElement === body;

/** The first control that can take focus among those these ids name. */
const findControl = (
  part: HTMLElement,
  ids: readonly string[],
): HTMLElement | undefined => {
  // Compared by value: an id made from a field's name can hold any character.
  const named = [part, ...part.querySelectorAll<HTMLElement>("[data-control]")];
  return ids
    .flatMap((id) => named.filter(({ dataset }) => dataset["control"] === id))
    .flatMap((holder) => [
      holder,
      ...holder.querySelectorAll<HTMLElement>(FOCUSABLE),
    ])
    .find(
      (control) => control.matches(FOCUSABLE) && !control.matches(":disabled"),
    );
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
  ...[part, machine, { onlyIfLost = false } = {}]: UseFocusRequestProps
): UseFocusRequestResult {
  const target = useDataViewsValue(machine.state, { select: readFocus });
  useLayoutEffect(() => {
    if (target === null) return;
    const root = part.current;
    if (root !== null) {
      const { ownerDocument } = root;
      const isFocusHere =
        isFocusLost(ownerDocument) ||
        (!onlyIfLost && root.contains(ownerDocument.activeElement));
      if (isFocusHere) moveFocus(root, target);
    }
    machine.focused();
  }, [target, part, machine, onlyIfLost]);
  return undefined;
}
