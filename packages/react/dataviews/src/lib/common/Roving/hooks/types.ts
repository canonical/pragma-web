import type { RovingContextValue } from "../types.js";

/**
 * The control that holds the nearest composite's stop, or `undefined` outside
 * one.
 *
 * @experimental The contract serves the query bar's composites and may change.
 */
export type UseRovingStopResult = RovingContextValue | undefined;

/**
 * What a roving item takes: the control's id, none while the element is no
 * control of the composite.
 *
 * @experimental The contract serves the query bar's composites and may change.
 */
export type UseRovingItemProps = readonly [id: string | undefined];

/**
 * What a roving item spreads onto its focusable element.
 *
 * @experimental The contract serves the query bar's composites and may change.
 */
export type UseRovingItemResult = {
  /** `0` while the control holds the tab stop, `-1` otherwise. */
  readonly tabIndex: 0 | -1;
  /** The id the host moves focus to the control by. */
  readonly "data-control": string | undefined;
};
