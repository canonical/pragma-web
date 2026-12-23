import { watchFocus } from "@canonical/dataviews-core/focus";
import { useCallback } from "react";
import type { UseFocusReportProps, UseFocusReportResult } from "./types.js";
import useStableCallback from "./useStableCallback.js";

/**
 * Tell a machine which control of its part has focus, and when focus left,
 * as the core's `watchFocus` does, for as long as the part is mounted.
 *
 * @returns What attaches to the part, one identity while `atOnce` holds.
 * @note Impure: once attached, it watches the document's focus.
 */
export default function useFocusReport(
  ...[machine, { atOnce } = {}]: UseFocusReportProps
): UseFocusReportResult {
  const arrive = useStableCallback(machine.arrive);
  const leave = useStableCallback(machine.leave);
  return useCallback(
    (part: HTMLElement) => watchFocus(part, { arrive, leave }, { atOnce }),
    [arrive, leave, atOnce],
  );
}
