import type { KeyboardEvent, RefObject } from "react";

/** Where the focus goes once a chip is removed. */
export type ChipFocusTarget = "next" | "previous" | "none";

export type UseSelectionChipsProps<Value extends string> = [
  selectedValues: readonly Value[],
  onChange: (values: Value[]) => void,
  inputRef: RefObject<HTMLInputElement | null>,
];

export type UseSelectionChipsResult = {
  /** The chip in the tab order, or -1 while the text field is. */
  activeIndex: number;
  /** Give the hook the element of a chip. */
  setChip: (index: number, chip: HTMLButtonElement | null) => void;
  /** Move the focus from the text field to the last chip. */
  focusLast: () => void;
  /** Leave no chip in the tab order. */
  reset: () => void;
  /** Take a value out of the selection, and move the focus. */
  remove: (index: number, target: ChipFocusTarget) => void;
  /** Handle a key pressed on a chip. */
  handleKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => void;
};
