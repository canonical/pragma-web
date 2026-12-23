import type { FocusTarget } from "../machine/index.js";
import findControl from "./findControl.js";
import findTabStopBeyond from "./findTabStopBeyond.js";
import isInside from "./isInside.js";
import readActiveElement from "./readActiveElement.js";
import type { MoveFocusOptions } from "./types.js";

/**
 * Move focus where a machine asks, and only while it is in the part or was
 * lost: a reader who went elsewhere stays there. Call it once the state that
 * asks is drawn, then the machine's `focused`, whether or not focus moved.
 *
 * Controls are found by their `data-control`, in shadow roots too. In a text
 * field that gets the focus, typing goes on from the text's end.
 *
 * @note Impure: reads and moves the document's focus.
 *
 * @param part - The element that holds the machine's controls.
 * @param target - The `focus` of the machine's state.
 * @param options - `onlyIfLost` leaves focus that is still in the part.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function moveFocus(
  part: Element,
  target: FocusTarget,
  { onlyIfLost = false }: MoveFocusOptions = {},
): void {
  const active = readActiveElement(part.ownerDocument);
  if (active !== null) {
    if (!isInside(active, part)) return;
    // A control disabled under the focus lost it: Firefox leaves it there,
    // and Chromium until it draws.
    if (onlyIfLost && !active.matches(":disabled")) return;
  }
  if (target.kind === "beyond") {
    const beyond = findTabStopBeyond(part, target.direction);
    // With nothing that way, focus leaves for the page.
    if (beyond === undefined) active?.blur();
    else beyond.focus();
    return;
  }
  const ids = target.kind === "control" ? [target.id] : target.ids;
  const control = findControl(part, ids);
  if (control === undefined || control === active) return;
  control.focus();
  if (control instanceof HTMLInputElement && control.selectionStart !== null) {
    control.setSelectionRange(control.value.length, control.value.length);
  }
}
