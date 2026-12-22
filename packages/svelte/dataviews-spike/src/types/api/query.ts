/**
 * The blocks the query bar is made of; each works without a provider. They
 * have stories and specs, and no import path (D83).
 */
import type { Snippet } from "svelte";
import type { MouseEventHandler } from "svelte/elements";
import type { NativeProps, Part } from "./component.js";
import type { LinkProps } from "./controls.js";

/** What a clause's operator asserts about a record. */
export type QueryChipCondition =
  "inclusion" | "exclusion" | "match" | "range" | "presence";

type PressHandler = MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>;

/** The remove control: absent, or named, and a button, a link or both. */
type RemoveProps =
  | { onremove?: undefined; removeHref?: undefined; removeLabel?: undefined }
  | { onremove: PressHandler; removeHref?: string; removeLabel: string }
  | { onremove?: PressHandler; removeHref: string; removeLabel: string };

export type QueryChipProps = RemoveProps & {
  /** The segments, in order, and at most one entry. */
  children: Snippet;
  /** Prefixes the parts' ids; required inside a query input. */
  id?: string;
  /** The whole clause, spoken as the name of the parts. */
  label?: string;
  severity?: "information" | "warning" | "error";
  /** Whether each segment is its own target, or the chip is one. */
  unity?: "separated" | "joined";
  disabled?: boolean;
} & NativeProps<"span", "id" | "label" | "aria-label">;

/** A part at fault always says why. */
type FaultProps =
  | { invalid?: false; description?: string }
  | { invalid: true; description: string };

type SegmentProps = FaultProps & {
  children: Snippet;
  /** Spoken in place of the text, such as "at least" for `≥`. */
  label?: string;
  /** Set on the operator's segment only. */
  condition?: QueryChipCondition;
};

export type QueryChipSegmentProps =
  | (SegmentProps & {
      /** Makes the segment a button. */
      onactivate: () => void;
    } & NativeProps<
        "button",
        "label" | "onclick" | "type" | "disabled" | "aria-label" | "tabindex"
      >)
  | (SegmentProps & { onactivate?: undefined } & NativeProps<
        "span",
        "label" | "aria-label"
      >);

/** A format template always comes with its spoken form. */
type FormatProps =
  | { template?: undefined; formatDescription?: string }
  | { template: string; formatDescription: string };

type EntryFaultProps =
  | { invalid?: false; description?: undefined }
  | { invalid: true; description: string };

export type QueryChipEntryProps = FormatProps &
  EntryFaultProps & {
    /** The typed text; bindable. */
    value: string;
    /** The input's accessible name. */
    label: string;
    /** Text after the typed text, such as a unit. */
    suffix?: string;
  } & NativeProps<
    "input",
    | "value"
    | "label"
    | "type"
    | "disabled"
    | "aria-invalid"
    | "aria-label"
    | "tabindex"
    | "defaultValue"
  >;

/** Exactly one of `label` and `aria-labelledby` names the list. */
export type QueryChipsProps = { children: Snippet } & (
  | { label: string; "aria-labelledby"?: never }
  | { label?: never; "aria-labelledby": string }
) &
  NativeProps<"ul", "label" | "role" | "aria-label" | "aria-labelledby">;

export type QueryInputOption = {
  readonly id: string;
  readonly label: string;
  /** The spoken name when it differs from the label. */
  readonly name?: string;
  /** A hint after the label, such as a count. */
  readonly hint?: string;
  readonly disabled?: boolean;
  /** The option already held: never chosen. */
  readonly current?: boolean;
  /** Neighbours in different groups are divided by a line. */
  readonly group?: string;
};

type ClearProps =
  | { onclear?: undefined; clearHref?: undefined; clearLabel?: undefined }
  | { onclear: PressHandler; clearHref?: string; clearLabel: string }
  | { onclear?: PressHandler; clearHref: string; clearLabel: string };

type LoadingProps =
  | { loading?: false; loadingLabel?: string }
  | { loading: true; loadingLabel: string };

/** Chips need the words for the ones an unfocused field hides. */
type ChipsProps =
  | { children?: undefined; hiddenLabel?: undefined }
  | { children: Snippet; hiddenLabel: (count: number) => string };

export type QueryInputProps = ClearProps &
  LoadingProps &
  ChipsProps & {
    /** The name of the entry and of its toolbar. */
    label: string;
    /** The keys the host handles, in words. */
    description?: string;
    /** The typed text; bindable. */
    value: string;
    /** The roving item holding the tab stop; bindable. */
    activeItem?: string;
    options?: readonly QueryInputOption[];
    onoptionselect?: (optionId: string) => void;
    /** Undefined once nothing is highlighted. */
    onhighlightchange?: (optionId: string | undefined) => void;
    /** Shown when there are no options. */
    emptyText?: string;
    footer?: string;
  } & NativeProps<
    "input",
    | "label"
    | "value"
    | "type"
    | "role"
    | "tabindex"
    | "autocomplete"
    | "defaultValue"
    | `aria-${"label" | "labelledby" | "expanded" | "controls" | "activedescendant" | "autocomplete"}`
  >;

/** A count above none always comes with its words. */
type AppliedProps =
  | { applied?: 0; appliedLabel?: string }
  | { applied: number; appliedLabel: string };

export type FilterButtonProps = AppliedProps & {
  /** The filter's name. */
  label: string | Snippet;
  /** What the applied clause asserts; its mark shows before the count. */
  condition?: QueryChipCondition;
  /** The panel's content. */
  children: Snippet;
  /** Whether the panel is open; bindable. React's `panelRef`. */
  open?: boolean;
  /** The panel's native toggle event. */
  ontoggle?: NativeProps<"div">["ontoggle"];
} & NativeProps<
    "button",
    | "label"
    | "ontoggle"
    | "popovertarget"
    | "popovertargetaction"
    | "aria-haspopup"
    | "aria-expanded"
    | "aria-controls"
  >;

export type FilterOptionsOption = {
  readonly value: string;
  readonly label: string;
  /** Where choosing the word leads; without one it is a button. */
  readonly href?: string;
  /** Whether the query holds the word's condition. */
  readonly current: boolean;
  /** The word's name while its value is excluded. */
  readonly excludedLabel?: string;
  readonly count?: string;
  /** Chooses the word, in place of following a plain click. */
  readonly onselect?: () => void;
};

export type FilterOptionsProps = {
  label: string | Snippet;
  options: readonly FilterOptionsOption[];
  /** Whether several words apply at once. */
  multiple?: boolean;
  condition?: QueryChipCondition;
  /** The words for what applies, carried by the group's name. */
  appliedLabel?: string;
  /** Draws each word that has an `href`. */
  link?: Snippet<[LinkProps]>;
} & NativeProps<"div", "label" | "role">;

export type FilterOptionsGridProps = { children: Snippet } & NativeProps<"div">;

export type QueryChipComponent = Part<QueryChipProps> & {
  readonly Segment: Part<QueryChipSegmentProps>;
  readonly Entry: Part<QueryChipEntryProps, "value">;
};
export type QueryChipsComponent = Part<QueryChipsProps>;
export type QueryInputComponent = Part<QueryInputProps, "value" | "activeItem">;
export type FilterButtonComponent = Part<FilterButtonProps, "open">;
export type FilterOptionsComponent = Part<FilterOptionsProps> & {
  readonly Grid: Part<FilterOptionsGridProps>;
};
