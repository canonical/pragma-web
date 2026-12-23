import type { FocusTarget } from "@canonical/dataviews-core/bindings";
import { moveFocus } from "@canonical/dataviews-core/focus";
import { useLayoutEffect } from "react";
import type { UseFocusRequestProps, UseFocusRequestResult } from "./types.js";
import useDataViewsValue from "./useDataViewsValue.js";

const readFocus = (state: {
  readonly focus: FocusTarget | null;
}): FocusTarget | null => state.focus;

/**
 * Move focus where a machine asks, once its state is drawn, as the core's
 * `moveFocus` does.
 *
 * @note Impure: moves focus in a layout effect.
 */
export default function useFocusRequest(
  ...[part, machine, { onlyIfLost } = {}]: UseFocusRequestProps
): UseFocusRequestResult {
  const target = useDataViewsValue(machine.state, { select: readFocus });
  useLayoutEffect(() => {
    if (target === null) return;
    if (part.current !== null) moveFocus(part.current, target, { onlyIfLost });
    machine.focused();
  }, [target, part, machine, onlyIfLost]);
  return undefined;
}
