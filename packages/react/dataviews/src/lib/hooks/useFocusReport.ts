import { type FocusEvent, useRef } from "react";
import type { UseFocusReportProps, UseFocusReportResult } from "./types.js";

/**
 * Tell a machine which control of its part has focus, and when focus left
 * the part. Two moves are told late, by where focus then is:
 *
 * - Focus that goes nowhere, a task later: the window lost it, or a focused
 *   control moved in the document and takes it back.
 * - A move during a press, once the press ended: the machine could otherwise
 *   take the pressed control from under the pointer.
 *
 * @note Impure: reads the document's focus, and hears the end of a press.
 */
export default function useFocusReport(
  ...[part, machine]: UseFocusReportProps
): UseFocusReportResult {
  const isPressing = useRef(false);
  const report = (): void => {
    const root = part.current;
    // The part can go before the task it left behind runs.
    if (root === null || isPressing.current) return;
    const { activeElement } = root.ownerDocument;
    if (!root.contains(activeElement)) {
      machine.leave();
      return;
    }
    const control = activeElement?.closest("[data-control]");
    const id = control?.getAttribute("data-control");
    if (id != null) machine.arrive(id);
  };
  return {
    onFocus: report,
    onBlur: ({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) => {
      if (relatedTarget === null) setTimeout(report);
      else if (!currentTarget.contains(relatedTarget) && !isPressing.current) {
        machine.leave();
      }
    },
    onPointerDownCapture: () => {
      isPressing.current = true;
      const press = new AbortController();
      const end = (): void => {
        press.abort();
        // The click that ends a press runs first.
        setTimeout(() => {
          isPressing.current = false;
          report();
        });
      };
      // A press that ends as a scroll ends in pointercancel instead.
      const options = { signal: press.signal };
      document.addEventListener("pointerup", end, options);
      document.addEventListener("pointercancel", end, options);
      // A context menu can take the pointerup of the press that opened it.
      document.addEventListener("contextmenu", end, options);
    },
  };
}
