import type { ListOption } from "@canonical/ds-utils";
import type { UseComboboxResult } from "@canonical/react-hooks";
import type { ComponentProps, ReactNode } from "react";
import type { Option, OptionGroup } from "../types.js";

/** A single selectable option displayed inside a ComboboxPopover. */
export type ComboboxOption<Value extends string = string> = Option<Value> & {
  /** Optional trailing count shown in muted text at the end of the row. */
  count?: number;
};

/** A collapsible category group containing options inside a ComboboxPopover. */
export type ComboboxOptionGroup<Value extends string = string> = OptionGroup<
  ComboboxOption<Value>
> & {
  /** Stable identifier for the group. Falls back to `label` when omitted. */
  id?: string;
  /**
   * Whether the group header renders a tri-state checkbox to select or deselect
   * all enabled options in the group. Applies only when `multiple` is true.
   * @default true
   */
  selectable?: boolean;
  /**
   * Whether the group starts expanded when expansion state is uncontrolled.
   * @default true
   */
  defaultExpanded?: boolean;
  /**
   * Explicit count displayed in the group header badge. When omitted and
   * `showGroupCounts` is true, the number of selected options in the group is
   * displayed while greater than zero.
   */
  count?: number;
};

/** An entry in a ComboboxPopover list: either a standalone option or a category group. */
export type ComboboxItem<Value extends string = string> =
  ComboboxOption<Value> | ComboboxOptionGroup<Value>;

/** An option as the text field's keys reach it. */
export type ComboboxEntry<Value extends string = string> = ListOption & {
  readonly option: ComboboxOption<Value>;
};

/** Selection state of a category group's options. */
export type ComboboxGroupSelectionState =
  "unchecked" | "indeterminate" | "checked";

/** Localisable copy for ComboboxPopover controls and empty state. */
export type ComboboxPopoverMessages = {
  /** Placeholder text for the optional search input. */
  searchPlaceholder?: string;
  /** Accessible label for the optional search input. */
  searchLabel?: string;
  /** Message displayed when no options match. */
  emptyState?: string;
  /** Label for the footer "Select all" action. */
  selectAll?: string;
  /** Label for the footer "Clear" action. */
  clear?: string;
  /** Label for the footer "Reset" action. */
  reset?: string;
  /** Accessible label for expanding a collapsed category group. */
  expandGroup?: (groupLabel: string) => string;
  /** Accessible label for collapsing an expanded category group. */
  collapseGroup?: (groupLabel: string) => string;
  /** Accessible label for a selectable category group's checkbox. */
  selectGroup?: (groupLabel: string) => string;
};

type OwnProps<Value extends string = string> = {
  /** Options and/or category groups to render in the popover list. */
  items: readonly ComboboxItem<Value>[];
  /** Currently selected option values. */
  selectedValues?: readonly NoInfer<Value>[];
  /** Called with the updated selection whenever an option, group, or footer action changes it. */
  onSelectedValuesChange?: (values: NoInfer<Value>[]) => void;
  /** Called when an individual option row is activated. */
  onOptionSelect?: (option: ComboboxOption<NoInfer<Value>>) => void;
  /**
   * Whether multiple options can be selected. Enables checkboxes on option rows
   * and tri-state checkboxes on selectable category group headers.
   * @default false
   */
  multiple?: boolean;
  /**
   * Whether the popover is open. When the native `popover` attribute is set,
   * syncs `showPopover()` / `hidePopover()`; otherwise toggles visibility via `hidden`.
   */
  open?: boolean;
  /** Accessible name for the options list when `listLabelledBy` is not set. */
  listLabel?: string;
  /** ID of an element labelling the options list (for example a field label). */
  listLabelledBy?: string;
  /**
   * Set by ComboboxInput, whose text field drives the list. Its combobox then
   * chooses the options, in place of `onOptionSelect`.
   */
  combobox?: UseComboboxResult<ComboboxEntry<NoInfer<Value>>>;
  /**
   * Whether to render the search input at the top of the popover.
   * Shown in filter triggers; hidden when the host trigger is itself the search input.
   * @default false
   */
  showSearch?: boolean;
  /** Controlled search query when `showSearch` is true. */
  searchValue?: string;
  /** Called when the user types in the popover's search input. */
  onSearchChange?: (query: string) => void;
  /** Custom filter predicate used when `showSearch` is true and filtering locally. */
  filterOption?: (
    option: ComboboxOption<NoInfer<Value>>,
    query: string,
  ) => boolean;
  /**
   * Whether to show a live selected-count badge on group headers that do not
   * specify an explicit `group.count`.
   * @default false
   */
  showGroupCounts?: boolean;
  /**
   * Whether to render the sticky footer with Select all, Clear, and optional Reset actions.
   * @default false
   */
  showFooter?: boolean;
  /**
   * Starting selection restored by the footer Reset action. Providing this or
   * `onReset` shows the Reset action in the footer.
   */
  initialSelectedValues?: readonly NoInfer<Value>[];
  /** Called when the footer Reset action is activated. */
  onReset?: () => void;
  /** Custom content rendered in place of the default empty state message when no options match. */
  emptyState?: ReactNode;
  /** Localisable labels and messages for built-in controls. */
  messages?: ComboboxPopoverMessages;
  /** Root path to the icon assets (default: `/icons`). */
  rootPath?: string;
};

/**
 * Props for ComboboxPopover, extending the native props of its `<div>` root.
 */
export type ComboboxPopoverProps<Value extends string = string> =
  OwnProps<Value> & Omit<ComponentProps<"div">, keyof OwnProps<Value>>;
