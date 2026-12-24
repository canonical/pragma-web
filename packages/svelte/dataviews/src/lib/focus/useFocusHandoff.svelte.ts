import { moveFocus } from "@canonical/dataviews-core/focus";
import { untrack } from "svelte";

/**
 * Keep the focus of a reader who reached a link before scripts took over:
 * the link gives way to a button, and that button takes the focus.
 *
 * @param getPart - Reads the element the part's controls are drawn in.
 * @param getScripted - Reads whether scripts have taken over.
 */
export default function useFocusHandoff(
  getPart: () => Element | undefined,
  getScripted: () => boolean,
): void {
  /** The `data-control` around the control that held the focus, if one did. */
  let handed = $state<string | null>(null);
  // Notes which control of the part holds the focus, once, after the first
  // drawing and before the next: the first shows a server's links, and the
  // next takes them away, and the focus with them.
  $effect(() => {
    untrack(() => {
      const part = getPart();
      if (part === undefined) return;
      const tree = part.getRootNode() as Document | ShadowRoot;
      const focused = tree.activeElement;
      if (focused === null || !part.contains(focused)) return;
      const control = focused.closest("[data-control]");
      if (control === null || !part.contains(control)) return;
      handed = control.getAttribute("data-control");
    });
  });
  // Puts the focus back where it was noted, once scripts have taken over and
  // the drawing that brought the buttons is done. Only focus that the drawing
  // lost moves: a control that stayed keeps it, and a link's button takes its
  // link's.
  $effect(() => {
    if (handed === null || !getScripted()) return;
    const id = handed;
    const part = untrack(getPart);
    untrack(() => {
      handed = null;
      if (part === undefined) return;
      moveFocus(part, { kind: "control", id }, { onlyIfLost: true });
    });
  });
}
