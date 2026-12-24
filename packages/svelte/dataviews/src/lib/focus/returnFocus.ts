import type { Attachment } from "svelte/attachments";

/**
 * Hand the focus back where it came from when a part leaves the page with
 * the focus inside it, so a reader is not left on nothing.
 *
 * A framework takes the part's elements away before it tells the part, and
 * the focus is gone by then: where the focus is is followed as it moves.
 *
 * @returns The attachment of the element the part's controls are drawn in.
 */
export default function returnFocus(): Attachment<HTMLElement> {
  return (part) => {
    /** Where the focus entered the part from. */
    let origin: HTMLElement | null = null;
    let inside = false;
    const enter = ({ relatedTarget: from }: FocusEvent): void => {
      const within = from instanceof Node && part.contains(from);
      // A window that takes the focus back names nowhere it came from.
      if (!within && !(inside && from === null)) {
        origin = from instanceof HTMLElement ? from : null;
      }
      inside = true;
    };
    const leave = ({ relatedTarget: to }: FocusEvent): void => {
      if (to instanceof Node) {
        inside = part.contains(to);
        return;
      }
      // The focus went to nothing: the reader put it there, the window lost
      // it, or the part is leaving, which alone keeps the note.
      queueMicrotask(() => {
        if (!part.isConnected) return;
        const tree = part.getRootNode() as Document | ShadowRoot;
        inside = part.contains(tree.activeElement);
      });
    };
    part.addEventListener("focusin", enter);
    part.addEventListener("focusout", leave);
    return () => {
      part.removeEventListener("focusin", enter);
      part.removeEventListener("focusout", leave);
      if (inside && origin?.isConnected) origin.focus();
    };
  };
}
