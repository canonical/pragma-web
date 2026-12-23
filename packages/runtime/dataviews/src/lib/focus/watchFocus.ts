import { PRESS_LANDING_MS } from "./constants.js";
import findFlatParent from "./findFlatParent.js";
import isInside from "./isInside.js";
import readActiveElement from "./readActiveElement.js";
import type { FocusListener, WatchFocusOptions } from "./types.js";

/**
 * Tell a machine which control of its part has focus, by the nearest
 * `data-control` around it, and when focus left, until stopped.
 *
 * Focus that goes nowhere has not left while the document still holds it in the
 * part: the window lost it. Unless told at once, it is looked for a task later,
 * since a control that was moved may take it back. Firefox says nothing of a
 * removed control, so there nothing is told until focus moves. Focus that is in
 * the part already is not told either, only its next move.
 *
 * @note Impure: listens to the part's focus and presses, and reads the
 * document's focus.
 *
 * @param part - The element that holds the machine's controls.
 * @param machine - What is told.
 * @param options - `atOnce` tells each move as it happens, in a press too.
 * @returns What stops it; nothing is told after.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function watchFocus(
  part: Element,
  machine: FocusListener,
  { atOnce = false }: WatchFocusOptions = {},
): () => void {
  const { ownerDocument } = part;
  const watching = new AbortController();
  const { signal } = watching;
  const heard = new Set<EventTarget>();
  /** The last move heard: each root around it hears the same event. */
  let latest: Event | null = null;
  /** The press under way, until what it moved can be told. */
  let pressing: AbortController | null = null;

  /** Listen to the roots around an element, and read its nearest control. */
  const trace = (element: Element): string | null => {
    let id: string | null = null;
    for (
      let at: Element | null = element;
      at !== null;
      at = at === part ? null : findFlatParent(at)
    ) {
      id ??= at.getAttribute("data-control");
      // A move within one shadow root is heard in that root alone.
      if (at.shadowRoot !== null) hear(at.shadowRoot);
    }
    return id;
  };
  /** The element with the focus, where it is in the part. */
  const readActive = (): Element | null => {
    const active = readActiveElement(ownerDocument);
    return active !== null && isInside(active, part) ? active : null;
  };
  const report = (): void => {
    if (signal.aborted || pressing !== null) return;
    const active = readActive();
    if (active === null) {
      machine.leave();
      return;
    }
    const id = trace(active);
    if (id !== null) machine.arrive(id);
    else if (atOnce) machine.leave();
  };
  const follow = (to: Element | null): void => {
    if (to === null && !atOnce) setTimeout(report);
    // A window that loses focus keeps it on the control, and gives it back.
    else if (to === null ? readActive() !== null : isInside(to, part)) return;
    else if (pressing === null) machine.leave();
  };
  /** Listen to one root's focus, once. */
  const hear = (root: Element | ShadowRoot): void => {
    if (heard.has(root)) return;
    heard.add(root);
    for (const type of ["focusin", "focusout"]) {
      root.addEventListener(
        type,
        (event) => {
          if (event === latest) return;
          latest = event;
          if (type === "focusin") report();
          else follow((event as FocusEvent).relatedTarget as Element | null);
        },
        { signal },
      );
    }
  };
  const press = (): void => {
    pressing?.abort();
    const current = new AbortController();
    pressing = current;
    const { signal: held } = current;
    const finish = (): void => {
      if (held.aborted) return;
      current.abort();
      pressing = null;
      report();
    };
    const options = { capture: true, signal: held };
    const end = (): void => {
      // The click that ends a press can come some tasks later, and moves focus
      // after its own event where a label was pressed. A dragged link or a
      // right press has none, and a key does not wait for one. The wait starts
      // after the page's own handlers, which can take long.
      setTimeout(() => setTimeout(finish, PRESS_LANDING_MS));
      ownerDocument.addEventListener(
        "click",
        () => setTimeout(finish),
        options,
      );
      ownerDocument.addEventListener("keydown", finish, options);
    };
    // A press that ends as a scroll ends in pointercancel instead, and the
    // menu that one opens can keep its pointerup. Heard first, before a control
    // stops it.
    for (const type of ["pointerup", "pointercancel", "contextmenu"]) {
      ownerDocument.addEventListener(type, end, options);
    }
  };

  hear(part);
  const active = readActive();
  if (active !== null) trace(active);
  if (!atOnce) {
    part.addEventListener("pointerdown", press, { capture: true, signal });
  }
  return () => {
    pressing?.abort();
    watching.abort();
  };
}
