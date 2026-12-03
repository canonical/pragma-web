import type { FocusEvent, RefObject } from "react";
import type {
  GetEntryProps,
  GetItemProps,
  GetMenuProps,
  QueryInputOption,
} from "../common/types.js";

/**
 * The props of {@link useActiveItem}: the toolbar, whose items carry
 * `data-roving-item`, whether scripts have run, then the host's item and
 * change handler.
 */
export type UseActiveItemProps = readonly [
  contentRef: RefObject<HTMLElement | null>,
  isMounted: boolean,
  options?: {
    /** The item the host says holds the stop, when it controls it. */
    activeItem?: string | undefined;
    /** Called with the item that claims the stop. */
    onActiveItemChange?: ((itemId: string) => void) | undefined;
  },
];

/** What {@link useActiveItem} returns. */
export type UseActiveItemResult = {
  /** The item that holds the stop. */
  activeItem: string;
  /** Moves the stop: tells the host, and keeps it when the host does not. */
  setActiveItem: (itemId: string) => void;
};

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
