import { useLayoutEffect, useRef } from "react";
import type {
  UseHydrationFocusHandoffProps,
  UseHydrationFocusHandoffResult,
} from "./types.js";

/**
 * The refs of a control only the server's page offers and of its successor
 * once scripts take over, and the handoff between them: whether the outgoing
 * control held focus is noted before hydration, and the successor takes that
 * focus after, so a reader who tabbed to it while the page loaded is not left
 * on nothing. Focus the outgoing control did not hold stays where it is.
 *
 * @note Impure: moves focus to the successor in a layout effect.
 */
export default function useHydrationFocusHandoff<
  TOutgoing extends HTMLElement = HTMLAnchorElement,
  TSuccessor extends HTMLElement = HTMLButtonElement,
>(
  ...[hydrated]: UseHydrationFocusHandoffProps
): UseHydrationFocusHandoffResult<TOutgoing, TSuccessor> {
  const outgoing = useRef<TOutgoing>(null);
  const successor = useRef<TSuccessor>(null);
  const outgoingHadFocus = useRef(false);
  useLayoutEffect(() => {
    if (!hydrated) {
      outgoingHadFocus.current =
        outgoing.current !== null &&
        outgoing.current === outgoing.current.ownerDocument.activeElement;
      return;
    }
    if (outgoingHadFocus.current) {
      outgoingHadFocus.current = false;
      successor.current?.focus();
    }
  }, [hydrated]);
  return { outgoing, successor };
}
