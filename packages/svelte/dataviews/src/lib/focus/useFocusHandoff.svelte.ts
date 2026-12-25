import { moveFocus } from "@canonical/dataviews-core/focus";
import { untrack } from "svelte";

/** What held the focus before scripts took over. */
type Handed = {
  /** The control, then each element around it, outwards. */
  readonly path: readonly Element[];
  /** The selector of the control that takes over from it, where one is given. */
  readonly successor: string | undefined;
};

/** The element with the focus, inside however many open shadow roots. */
const readFocused = ({
  activeElement,
}: Document | ShadowRoot): Element | null =>
  activeElement?.shadowRoot?.activeElement
    ? readFocused(activeElement.shadowRoot)
    : activeElement;

/**
 * Keep the focus of a reader who reached a control before scripts took over:
 * a link gives way to a button, a submit is hidden, a field typed in is drawn
 * elsewhere, and the control that takes over from it takes the focus.
 *
 * @param getPart - Reads the element the part's controls are drawn in.
 * @param getScripted - Reads whether scripts have taken over.
 * @param successors - The controls that carry no `data-control` of their own
 * and go as scripts take over: the selector of each, with the selector, within
 * the part, of the one that takes over from it.
 */
export default function useFocusHandoff(
  getPart: () => Element | undefined,
  getScripted: () => boolean,
  successors: Readonly<Record<string, string>> = {},
): void {
  let handed = $state.raw<Handed | null>(null);
  const note = (control: Element | null): void => {
    const path: Element[] = [];
    for (let at = control; at !== null; at = at.parentElement) path.push(at);
    handed = {
      path,
      successor: Object.entries(successors).find(([outgoing]) =>
        control?.matches(outgoing),
      )?.[1],
    };
  };
  // Notes what holds the focus, once, before the part is drawn over a
  // server's page: what a reader edited there is told to the machines as the
  // first drawing ends, and can redraw a control before any other effect. The
  // part's own element is not known yet, so all around the focus is noted.
  $effect.pre(() => {
    untrack(() => {
      if (!getScripted()) note(readFocused(document));
    });
  });
  // Notes it again, once, where the document could not tell: the part is in
  // a closed shadow root or in another document, or a control of its has a
  // shadow root. It runs after the first drawing and before the next, which
  // takes a server's links away, and the focus with them.
  $effect(() => {
    untrack(() => {
      const part = getPart();
      if (part === undefined || handed?.path.includes(part)) return;
      // A part drawn in an element of its own, not on the page yet, is in no
      // tree that could hold the focus.
      const tree = part.getRootNode() as Partial<DocumentOrShadowRoot>;
      note(tree.activeElement ?? null);
    });
  });
  // Puts the focus back where it was noted, once scripts have taken over and
  // the drawing that brought the buttons is done. Only focus that the drawing
  // lost moves: a control that stayed keeps it, and a link's button takes its
  // link's.
  $effect(() => {
    if (handed === null || !getScripted()) return;
    const { path, successor } = handed;
    const part = untrack(getPart);
    untrack(() => {
      handed = null;
      // Focus outside the part is another's to hand on.
      if (part === undefined || !path.includes(part)) return;
      if (successor === undefined) {
        const id = path
          .slice(0, path.indexOf(part) + 1)
          .find((element) => element.hasAttribute("data-control"))
          ?.getAttribute("data-control");
        if (id == null) return;
        moveFocus(part, { kind: "control", id }, { onlyIfLost: true });
        return;
      }
      // A control the stylesheet hides has the focus until the browser next
      // draws.
      const tree = part.getRootNode() as Document | ShadowRoot;
      const { activeElement, body } = part.ownerDocument;
      const isLost = activeElement === null || activeElement === body;
      if (!isLost && tree.activeElement !== path.at(0)) return;
      part.querySelector<HTMLElement>(successor)?.focus();
    });
  });
}
