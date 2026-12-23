import {
  createFilters,
  type FiltersConfig,
} from "@canonical/dataviews-core/bindings";
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import {
  useDataViewsValue,
  useFocusRequest,
  useIsHydrated,
  useMachine,
  useStableCallback,
  useStableValue,
} from "../../../../../../hooks/index.js";
import type { UseFiltersProps, UseFiltersResult } from "./types.js";

/** Two lists marking the same fields, in the same order. */
const isSameList = (
  a: readonly string[] | undefined,
  b: readonly string[] | undefined,
): boolean => JSON.stringify(a) === JSON.stringify(b);

/**
 * The filters form's machine and what it shows, over the root's own records,
 * and focus moved where a command asks.
 *
 * "More filters" that a reader opened before scripts ran is opened in the
 * machine as the form hydrates, and stays open under another provider.
 *
 * @note Impure: observes the machine while mounted, and once, released at
 * once, as it creates one where scripts run already. Reads the disclosure,
 * listens for its summary's clicks and moves focus.
 */
export default function useFilters(
  ...[formRef, root, { primary }]: UseFiltersProps
): UseFiltersResult {
  const { inputs } = root;
  const marked = useStableValue(primary, isSameList);
  const config = useMemo(
    (): FiltersConfig => ({ inputs, primary: marked }),
    [inputs, marked],
  );
  const hydrated = useIsHydrated();
  /** Whether "More filters" was open as last drawn. */
  const wasOpen = useRef(false);
  const filters = useMachine(
    (context, options: FiltersConfig) => {
      const machine = createFilters(context, options);
      // Where scripts run already, it is drawn so from the first frame:
      // observed once and released, it knows, and nothing is left listening.
      if (hydrated) machine.observe()();
      // Open under another provider before it is drawn: closed for a moment,
      // the platform would tell of a toggle, and close it.
      if (wasOpen.current) machine.setMoreOpen(true);
      return machine;
    },
    root,
    config,
  );
  const state = useDataViewsValue(filters.state);
  useFocusRequest(formRef, filters);
  const moreRef = useRef<HTMLDetailsElement>(null);
  useLayoutEffect(() => {
    if (moreRef.current?.open === true) filters.setMoreOpen(true);
  }, [filters]);
  const isOpen = state.more?.open === true;
  useLayoutEffect(() => {
    wasOpen.current = isOpen;
  }, [isOpen]);
  const toggleMore = useStableCallback((event: Event): void => {
    // The machine opens it, and places the controls at once: the platform
    // tells of a toggle only in a later task.
    event.preventDefault();
    filters.setMoreOpen(!isOpen);
  });
  // Heard on the element itself: Enter and Space activate it as a click.
  const summaryRef = useCallback(
    (summary: HTMLElement) => {
      summary.addEventListener("click", toggleMore);
      return () => {
        summary.removeEventListener("click", toggleMore);
      };
    },
    [toggleMore],
  );
  return { filters, state, moreRef, summaryRef };
}
