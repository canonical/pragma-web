import type { UseRovingItemProps, UseRovingItemResult } from "./types.js";
import useRovingStop from "./useRovingStop.js";

/**
 * Makes an element one control of a roving composite: in the tab order only
 * while it holds the stop. It handles no keys and moves no focus: the host
 * does both.
 *
 * @returns The props to spread onto the control's element, or `undefined`
 * outside a roving context.
 */
export default function useRovingItem(
  ...[id]: UseRovingItemProps
): UseRovingItemResult | undefined {
  const stop = useRovingStop();
  return stop === undefined
    ? undefined
    : { tabIndex: id === stop ? 0 : -1, "data-control": id };
}
