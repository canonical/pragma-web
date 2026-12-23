import type { FocusListener } from "@canonical/dataviews-core/focus";

/**
 * Tell a machine of focus as a form's group needs: of each control as focus
 * enters it, at once, and of leaving only as focus leaves the whole group.
 *
 * @returns What stops it.
 */
export default function watchGroup(
  part: Element,
  machine: FocusListener,
): () => void {
  const watching = new AbortController();
  const { signal } = watching;
  part.addEventListener(
    "focusin",
    ({ target }) => {
      const id = (target as Element)
        .closest("[data-control]")
        ?.getAttribute("data-control");
      if (id != null) {
        machine.arrive(id);
      }
    },
    { signal },
  );
  part.addEventListener(
    "focusout",
    (event) => {
      const { relatedTarget } = event as FocusEvent;
      if (!part.contains(relatedTarget as Node | null)) {
        machine.leave();
      }
    },
    { signal },
  );
  return () => watching.abort();
}
