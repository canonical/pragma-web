import isInside from "./isInside.js";
import readActiveElement from "./readActiveElement.js";

/**
 * Give the focus back as a popover of one shadow root closes: the platform
 * compares the document's active element, which there is the host. It goes
 * back before the popover hides, so it is never lost. A dialog needs none of
 * this: the platform gives its focus back, in a shadow root too.
 *
 * @returns What stops it.
 */
export default function returnFocus(root: ShadowRoot): () => void {
  const openers = new WeakMap<EventTarget, Element | null>();
  const listening = new AbortController();
  root.addEventListener(
    "beforetoggle",
    (event) => {
      const { target: layer } = event;
      if (
        !(layer instanceof Element) ||
        layer instanceof HTMLDialogElement
      ) {
        return;
      }
      const active = readActiveElement();
      if ((event as ToggleEvent).newState === "open") {
        openers.set(layer, active);
        return;
      }
      const opener = openers.get(layer);
      if (opener instanceof HTMLElement && isInside(active, layer)) {
        opener.focus();
      }
    },
    // The event does not bubble, so it is heard on its way down.
    { capture: true, signal: listening.signal },
  );
  return () => listening.abort();
}
