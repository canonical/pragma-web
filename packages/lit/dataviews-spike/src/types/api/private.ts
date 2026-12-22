/**
 * What the package keeps to itself: the query bar's blocks (D83) and the
 * directive behind every row. Nothing here is exported or has a tag.
 *
 * A block is a template function, drawn inside its host's shadow root with
 * its sheet in the host's styles: labels, forms, popovers and the
 * suggestions' references then stay in one root. Its stories draw it in a
 * host of their own.
 */

import type { ReadonlyChannel } from "@canonical/dataviews-core";
import type { TemplateResult } from "lit";
import type { DirectiveResult } from "lit/directive.js";

/** The Condition family's values, which pick a mark. */
export type Condition =
  "inclusion" | "exclusion" | "match" | "range" | "presence";

/** A control that takes a click over, and is a link where `href` is given. */
export type Command = {
  readonly label: string;
  readonly href?: string;
  readonly run: () => void;
};

/** React's `QueryChip.Segment`: a button where `activate` is given. */
export type QueryChipSegment = {
  readonly text: string;
  readonly label?: string;
  readonly condition?: Condition;
  readonly activate?: () => void;
  readonly fault?: string;
};

/** React's `QueryChip.Entry`: the one text input a chip can hold. */
export type QueryChipEntry = {
  readonly value: string;
  readonly change: (value: string) => void;
  readonly label: string;
  readonly placeholder?: string;
  readonly suffix?: string;
  /** Never the template without its spoken form. */
  readonly format?: { readonly template: string; readonly description: string };
  readonly invalid?: string;
};

export type QueryChip = {
  readonly id: string;
  readonly label?: string;
  readonly segments: readonly QueryChipSegment[];
  readonly entry?: QueryChipEntry;
  readonly severity?: "information" | "warning" | "error";
  readonly unity?: "separated" | "joined";
  readonly disabled?: boolean;
  readonly remove?: Command;
};
export declare function renderQueryChip(chip: QueryChip): TemplateResult;
export declare function renderQueryChips(options: {
  readonly label: string;
  readonly chips: readonly QueryChip[];
}): TemplateResult;

/** One word of a filter. */
export type FilterOption = {
  readonly value: string;
  readonly current: boolean;
  readonly command: Command;
  readonly excludedLabel?: string;
  readonly count?: string;
};
export declare function renderFilterOptions(options: {
  readonly label: string;
  readonly options: readonly FilterOption[];
  readonly multiple: boolean;
  readonly condition?: Condition;
  readonly appliedLabel?: string;
}): TemplateResult;

/** A filter behind a button. The panel is a popover in the same root. */
export declare function renderFilterButton(options: {
  readonly id: string;
  readonly label: string;
  readonly applied?: { readonly count: number; readonly label: string };
  readonly condition?: Condition;
  readonly disabled?: boolean;
  readonly panel: TemplateResult;
}): TemplateResult;

/** The entry, its chips and its suggestions: a toolbar, a form, a listbox. */
export declare function renderQueryInput(options: {
  readonly label: string;
  readonly description?: string;
  readonly name?: string;
  readonly value: string;
  readonly change: (value: string) => void;
  readonly placeholder?: string;
  readonly chips: readonly QueryChip[];
  readonly chipsLabel: string;
  readonly hiddenLabel: (count: number) => string;
  readonly suggestions: readonly {
    readonly id: string;
    readonly label: string;
    readonly detail?: string;
    readonly group?: string;
    readonly select: () => void;
  }[];
  readonly loadingLabel?: string;
  readonly emptyText?: string;
  readonly footer?: string;
  readonly clear?: Command;
  /** The item holding the tab stop, from the host's roving controller. */
  readonly activeItem: string;
}): TemplateResult;

/**
 * Binds one place in a template to a channel: a change writes that place and
 * updates no element. The table's rows are drawn with it.
 */
export declare function observe<T, TSelected = T>(
  channel: ReadonlyChannel<T>,
  select?: (value: T) => TSelected,
): DirectiveResult;
