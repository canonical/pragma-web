import type { Attachment } from "svelte/attachments";
import { on } from "svelte/events";

/**
 * Hand focus on when the control that has it, inside this element, is
 * disabled or removed: neither reports a blur, and the reader would be left
 * on nothing.
 */
export default function rescueFocus(
  getFallback: () => HTMLElement | null | undefined,
): Attachment<HTMLElement> {
  return (part) => {
    let focused: HTMLElement | null = null;
    const observer = new MutationObserver(() => {
      if (focused?.isConnected && !focused.matches(":disabled")) return;
      const isLost = focused !== null;
      focused = null;
      const { activeElement, body } = document;
      if (
        isLost &&
        (activeElement === body ||
          !activeElement?.isConnected ||
          activeElement.matches(":disabled"))
      ) {
        getFallback()?.focus();
      }
    });
    observer.observe(part, {
      childList: true,
      subtree: true,
      attributeFilter: ["disabled"],
    });
    const stops = [
      on(part, "focusin", ({ target }) => {
        focused = target as HTMLElement;
      }),
      on(part, "focusout", ({ relatedTarget }) => {
        // Focus leaving for nowhere may be its control going away.
        if (relatedTarget !== null) focused = null;
      }),
    ];
    return () => {
      observer.disconnect();
      for (const stop of stops) stop();
    };
  };
}
