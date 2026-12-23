import { useEffect, useRef, useState } from "react";
import { readArrowSide } from "../utils/index.js";
import type {
  UseSelectionChipsProps,
  UseSelectionChipsResult,
} from "./types.js";

/**
 * Hold the focus among the chips of a text field that stands after them.
 *
 * The arrow keys go from chip to chip and into the field, in reading order.
 * Backspace and Delete remove a chip and focus the one before or after it, or
 * the field once none is left.
 *
 * @param props - The values shown as chips, the function called with those
 *   left once one is removed, and the text field
 * @returns The active chip, and what the chips and the field call
 */
export default function useSelectionChips<Value extends string>(
  ...[selectedValues, onChange, inputRef]: UseSelectionChipsProps<Value>
): UseSelectionChipsResult {
  const [activeIndex, setActiveIndex] = useState(-1);
  const chips = useRef<(HTMLButtonElement | null)[]>([]);
  const pendingFocusIndex = useRef<number | null>(null);

  const focusChip = (index: number) => {
    setActiveIndex(index);
    chips.current.at(index)?.focus();
  };

  const focusInput = () => {
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  // Restore focus after a chip is removed via keyboard or focused click.
  useEffect(() => {
    const targetIndex = pendingFocusIndex.current;
    if (targetIndex === null) {
      return;
    }
    pendingFocusIndex.current = null;
    if (selectedValues.length === 0) {
      setActiveIndex(-1);
      inputRef.current?.focus();
      return;
    }
    const clampedIndex = Math.min(targetIndex, selectedValues.length - 1);
    setActiveIndex(clampedIndex);
    chips.current.at(clampedIndex)?.focus();
  }, [selectedValues, inputRef]);

  const remove: UseSelectionChipsResult["remove"] = (index, target) => {
    if (target !== "none") {
      pendingFocusIndex.current =
        target === "previous" ? Math.max(0, index - 1) : index;
    }
    onChange(selectedValues.filter((_, at) => at !== index));
  };

  return {
    activeIndex,
    setChip: (index, chip) => {
      chips.current[index] = chip;
    },
    focusLast: () => focusChip(selectedValues.length - 1),
    reset: () => setActiveIndex(-1),
    remove,
    handleKeyDown: (event, index) => {
      const side = readArrowSide(event);
      if (side === "start") {
        event.preventDefault();
        focusChip(Math.max(0, index - 1));
      } else if (side === "end") {
        event.preventDefault();
        if (index < selectedValues.length - 1) {
          focusChip(index + 1);
        } else {
          focusInput();
        }
      } else if (event.key === "Backspace") {
        event.preventDefault();
        remove(index, "previous");
      } else if (event.key === "Delete") {
        event.preventDefault();
        remove(index, "next");
      }
    },
  };
}
