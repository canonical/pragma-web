import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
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
  /** Currently selected option values. Bindable. */
  selectedValues?: NoInfer<Value>[];
  /** Called with the updated selection whenever an option, group, or footer action changes it. */
  onselectedvalueschange?: (values: NoInfer<Value>[]) => void;
  /** Called when an individual option row is activated. */
  onoptionselect?: (option: ComboboxOption<NoInfer<Value>>) => void;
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
  /** Explicit ID applied to the scrollable list container (used by hosts for `aria-controls`). */
  listId?: string;
  /** Value of the currently keyboard-highlighted option (for `aria-activedescendant` coordination). Bindable. */
  highlightedValue?: string;
  /** Called when internal keyboard navigation updates the highlighted option value. */
  onhighlightchange?: (value: string | undefined) => void;
  /**
   * Whether to render the search input at the top of the popover.
   * Shown in filter triggers; hidden when the host trigger is itself the search input.
   * @default false
   */
  showSearch?: boolean;
  /** Search query when `showSearch` is true. Bindable. */
  searchValue?: string;
  /** Called when the user types in the popover's search input. */
  onsearchchange?: (query: string) => void;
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
   * `onreset` shows the Reset action in the footer.
   */
  initialSelectedValues?: readonly NoInfer<Value>[];
  /** Called when the footer Reset action is activated. */
  onreset?: () => void;
  /** Custom text or snippet rendered in place of the default empty state message when no options match. */
  emptyState?: string | Snippet;
  /** Localisable labels and messages for built-in controls. */
  messages?: ComboboxPopoverMessages;
  /** Root path to the icon assets (default: `/icons`). */
  rootPath?: string;
};

/**
 * Props for ComboboxPopover, extending the native props of its `<div>` root.
 */
export type ComboboxPopoverProps<Value extends string = string> =
  OwnProps<Value> & Omit<HTMLAttributes<HTMLDivElement>, keyof OwnProps<Value>>;
