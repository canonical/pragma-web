import { assertInvariant } from "@canonical/dataviews-core/bindings";
import { watchTabStops } from "@canonical/dataviews-core/focus";
import { useLayoutEffect, useState } from "react";
import type { UseTabStopProps, UseTabStopResult } from "./types.js";

/**
 * The table's tab index: 0 where Tab reaches nothing inside, else -1.
 *
 * @note Impure: observes the committed table until unmount.
 */
export default function useTabStop(
  ...[headerRow, hasLinks]: UseTabStopProps
): UseTabStopResult {
  const [measured, setMeasured] = useState<boolean | null>(null);
  useLayoutEffect(
    () =>
      watchTabStops(
        assertInvariant(
          headerRow.current?.closest("table"),
          "a committed table around its header row",
        ),
        setMeasured,
      ),
    [headerRow],
  );
  // A column's own content is not guessed: a wrong guess there costs one tab
  // stop, not the scroll.
  return (measured ?? hasLinks) ? -1 : 0;
}
