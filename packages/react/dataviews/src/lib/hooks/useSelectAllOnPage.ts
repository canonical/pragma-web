import {
  type PageSelection,
  readPageSelection,
} from "@canonical/dataviews-core/bindings";
import { useCallback, useMemo } from "react";
import type {
  UseSelectAllOnPageProps,
  UseSelectAllOnPageResult,
} from "./types.js";
import useDataViewsValue from "./useDataViewsValue.js";

/** Whether two readings show the same; each has a toggle of its own. */
const isShownAlike = (a: PageSelection, b: PageSelection): boolean =>
  a.checked === b.checked && a.mixed === b.mixed;

/**
 * Follow how much of the page is selected, and what selects or clears it all.
 * Its scope is the identities given, which a control's name should say.
 */
export default function useSelectAllOnPage(
  ...[selection, ids]: UseSelectAllOnPageProps
): UseSelectAllOnPageResult {
  const readPage = useCallback(
    () => readPageSelection(selection, ids),
    [selection, ids],
  );
  const { checked, mixed } = useDataViewsValue(selection.state, {
    select: readPage,
    isEqual: isShownAlike,
  });
  // Read as it is pressed: the reading held may be of an earlier page.
  const toggle = useCallback(() => {
    readPage().toggle();
  }, [readPage]);
  return useMemo(() => ({ checked, mixed, toggle }), [checked, mixed, toggle]);
}
