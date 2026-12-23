import type { RefObject } from "react";

/**
 * The props of {@link useChipLayout}: the content row, which holds the chips'
 * list and the entry.
 */
export type UseChipLayoutProps = readonly [
  contentRef: RefObject<HTMLElement | null>,
];

/** What {@link useChipLayout} returns. */
export type UseChipLayoutResult = {
  /** How many chips do not fit on the field's one line. */
  hiddenCount: number;
  /** Measures again, as when focus enters or leaves the field. */
  measure: () => void;
};
