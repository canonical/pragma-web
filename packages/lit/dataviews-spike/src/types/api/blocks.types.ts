/**
 * The query blocks' types. Public only if D83 keeps React's five blocks
 * public; `index.ts` lists them apart, so ruling them private is one deletion.
 */

/** The Condition family's values, which pick a mark. */
export type QueryChipCondition =
  | "inclusion"
  | "exclusion"
  | "match"
  | "range"
  | "presence";

/** A chip's part: text, or a button once `activatable` and scripted. */
export type QueryChipSegment = {
  readonly id: string;
  readonly text: string;
  /** Spoken in place of the text, such as "at least" for `≥`. */
  readonly label?: string;
  readonly condition?: QueryChipCondition;
  readonly activatable?: boolean;
  /** Why the part is refused; shown with Error's glyph. */
  readonly fault?: string;
};

/** The one text input a chip can hold. */
export type QueryChipEntry = {
  readonly value: string;
  readonly label: string;
  readonly placeholder?: string;
  readonly suffix?: string;
  /** A format with its spoken form: never one without the other. */
  readonly format?: { readonly template: string; readonly description: string };
  /** Why the typed text cannot be read. */
  readonly invalid?: string;
};

/** One query chip, as data. React composes the same parts as children. */
export type QueryChipModel = {
  readonly id: string;
  /** The whole clause, spoken as the name of the chip's parts. */
  readonly label?: string;
  readonly segments: readonly QueryChipSegment[];
  readonly entry?: QueryChipEntry;
  readonly severity?: "information" | "warning" | "error";
  readonly unity?: "separated" | "joined";
  readonly disabled?: boolean;
  /** Shows the remove control, a link where `href` is given. */
  readonly remove?: { readonly label: string; readonly href?: string };
};

/** `ds-query-chip`. */
export type QueryChipProps = { chip: QueryChipModel | undefined };

/** `ds-query-chips`. */
export type QueryChipsProps = {
  chips: readonly QueryChipModel[];
  label: string;
};

/** A suggestion. */
export type QueryInputOption = {
  readonly id: string;
  readonly label: string;
  readonly detail?: string;
  readonly group?: string;
};

/** `ds-query-input`. */
export type QueryInputProps = {
  label: string;
  /** The keys the host handles, as the toolbar's description. */
  description: string | undefined;
  value: string;
  /** The entry's name in the GET form this element draws. */
  name: string | undefined;
  placeholder: string | undefined;
  chips: readonly QueryChipModel[];
  chipsLabel: string | undefined;
  /** Words for the chips an unfocused field hides. Required with chips. */
  hiddenLabel: ((count: number) => string) | undefined;
  options: readonly QueryInputOption[];
  /** Words while suggestions load; giving them shows the spinner. */
  loadingLabel: string | undefined;
  emptyText: string | undefined;
  footer: string | undefined;
  disabled: boolean;
  /** The clear control, a link where `href` is given. */
  clear: { readonly label: string; readonly href?: string } | undefined;
  /** The item that holds the tab stop. Left out, the element keeps it. */
  activeItem: string | undefined;
};

/** `ds-filter-button`. The panel's content is its `panel` slot. */
export type FilterButtonProps = {
  label: string;
  /** What applies, such as 2 with "2 applied"; undefined for nothing. */
  applied: { readonly count: number; readonly label: string } | undefined;
  condition: QueryChipCondition | undefined;
  disabled: boolean;
};

/** One word of `ds-filter-options`. */
export type FilterOptionsOption = {
  readonly value: string;
  readonly label: string;
  readonly href?: string;
  readonly current: boolean;
  readonly excludedLabel?: string;
  readonly count?: string;
};

/** `ds-filter-options`. */
export type FilterOptionsProps = {
  label: string;
  options: readonly FilterOptionsOption[];
  multiple: boolean;
  condition: QueryChipCondition | undefined;
  appliedLabel: string | undefined;
};

/** The blocks' events. None bubbles or crosses a root; two can be cancelled. */
export type QueryChipEventMap = {
  "segment-activate": CustomEvent<{ readonly id: string; readonly segment: string }>;
  "entry-change": CustomEvent<{ readonly id: string; readonly value: string }>;
  /** Cancel it to keep a remove link from navigating. */
  "chip-remove": CustomEvent<{ readonly id: string }>;
};
export type QueryInputEventMap = QueryChipEventMap & {
  "value-change": CustomEvent<{ readonly value: string }>;
  "option-select": CustomEvent<{ readonly id: string }>;
  "highlight-change": CustomEvent<{ readonly id: string | undefined }>;
  "active-item-change": CustomEvent<{ readonly id: string }>;
  /** Cancel it to keep the clear link from navigating. */
  clear: CustomEvent<null>;
};
export type FilterOptionsEventMap = {
  /** Cancel it to keep a word's link from navigating. */
  "option-select": CustomEvent<{ readonly value: string }>;
};
export type FilterButtonEventMap = {
  /** The panel opened or closed, however it did. */
  toggle: ToggleEvent;
};
