import type { ComponentProps, ReactNode } from "react";
import type {
  ComboboxItem,
  ComboboxOption,
  ComboboxPopoverMessages,
} from "../ComboboxPopover/index.js";

/** Localisable copy for ComboboxInput trigger chips and popover controls. */
export type ComboboxInputMessages = ComboboxPopoverMessages & {
  /** Accessible label for removing a selected chip (for example `"Remove Apple"`). */
  removeChip?: (label: string) => string;
  /** Announced while the list is open, and as typing changes it. */
  optionCount?: (count: number) => string;
  /** Announced while the list is open and the field is `aria-busy`. */
  loading?: string;
};

type OwnProps<Value extends string = string> = {
  /** Options and/or category groups available to filter and choose from. */
  options: readonly ComboboxItem<Value>[];
  /**
   * Controlled selection: a single option value string when `multiple` is false,
   * or an array of option values when `multiple` is true.
   */
  value?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
  /**
   * Initial uncontrolled selection when `value` is omitted.
   */
  defaultValue?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
  /**
   * Called whenever the selection changes. Emits `Value | undefined` in single
   * mode and `Value[]` in multiple mode.
   */
  onChange?: (value: NoInfer<Value> | NoInfer<Value>[] | undefined) => void;
  /**
   * Whether multiple options can be selected and displayed as removable chips
   * inside the trigger.
   * @default false
   */
  multiple?: boolean;
  /**
   * Name of the hidden input(s) carrying each selected value for native HTML
   * form submission. The visible text input stays unnamed.
   */
  name?: string;
  /** Custom filter predicate matching typed query text against an option. */
  filterOption?: (
    option: ComboboxOption<NoInfer<Value>>,
    query: string,
  ) => boolean;
  /**
   * Resolves a display label for a selected value not present in `options`
   * (for example while remote options load). Defaults to the raw value string.
   */
  resolveOptionLabel?: (value: NoInfer<Value>) => string;
  /**
   * Whether to show a live selected-count badge on category group headers in
   * the popover.
   * @default false
   */
  showGroupCounts?: boolean;
  /**
   * Whether to render the sticky popover footer (Select all, Clear, optional Reset).
   * @default false
   */
  showFooter?: boolean;
  /**
   * Starting selection restored by the popover footer Reset action. Providing
   * this or `onReset` shows the Reset action when `showFooter` is true.
   */
  initialSelectedValues?: readonly NoInfer<Value>[];
  /** Called when the popover footer Reset action is activated. */
  onReset?: () => void;
  /**
   * Custom content rendered in the popover when no options match the query. A
   * string is announced too; for anything else, `messages.emptyState` is.
   */
  emptyState?: ReactNode;
  /** Localisable labels and messages for chips and popover controls. */
  messages?: ComboboxInputMessages;
  /** Root path to the icon assets (default: `/icons`). */
  rootPath?: string;
};

/**
 * Props for ComboboxInput, extending the native props of its text `<input>`
 * (excluding `type` and `multiple`, which the combobox owns). `className` and
 * `style` target the outer wrapper; `id`, `ref`, `disabled`, `readOnly`,
 * `placeholder`, and ARIA attributes target the native `<input>`.
 */
export type ComboboxInputProps<Value extends string = string> =
  OwnProps<Value> &
    Omit<ComponentProps<"input">, keyof OwnProps<Value> | "type" | "multiple">;
