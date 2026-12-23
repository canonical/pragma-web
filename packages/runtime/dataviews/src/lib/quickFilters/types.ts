/**
 * The quick filters as data: each filter by how it shows and by its field's
 * kind, the commands that edit them, and the walk that adds one filter in a
 * narrow sheet.
 */

import type { KeyPress } from "../keyboard/index.js";
import type { FocusCommands, FocusState, Machine } from "../machine/index.js";
import type {
  PredicateCondition,
  PredicateOperand,
  PredicateOperator,
} from "../query/index.js";
import type { FieldKind } from "../schema/index.js";
import type { HiddenField } from "../wire/index.js";

/** How a quick filter shows: its values as words, or a button with a panel. */
type QuickFilterArrangement = "words" | "button";

/** What every quick filter says, whatever its field's kind. */
type QuickFilterBase = {
  readonly field: string;
  readonly label: string;
  /** How many values its clauses hold. */
  readonly applied: number;
  /** That in words, such as "none of 1"; null where nothing applies. */
  readonly appliedLabel: string | null;
  /** The mark its clauses share, or null. */
  readonly condition: PredicateCondition | null;
};

/** One word of a field that shows its values as words. */
type QuickFilterWord = {
  readonly id: string;
  readonly label: string;
  readonly current: boolean;
  /** Its name while a none-of clause leaves its value out, or null. */
  readonly excludedLabel: string | null;
  /** Where choosing it leads, until scripts run. */
  readonly href: string | null;
};

/** One checkbox of a panel. */
type QuickFilterOption = {
  readonly id: string;
  readonly label: string;
  readonly checked: boolean;
  /** The source no longer offers the set, so it may only shrink. */
  readonly disabled: boolean;
  /** How many records hold it, in words; null where nobody counted. */
  readonly count: string | null;
  /** What a GET form submits; `name` is null without an address. */
  readonly name: string | null;
  readonly value: string;
};

/** One typed bound or text. */
type QuickFilterInput = {
  readonly id: string;
  readonly operator: PredicateOperator;
  readonly label: string;
  readonly value: string;
  /** Why what is typed does not apply, or null. */
  readonly fault: string | null;
  readonly name: string | null;
};

/** One radio of a presence panel. */
type QuickFilterChoice = {
  readonly id: string;
  readonly label: string;
  readonly current: boolean;
  readonly name: string | null;
  readonly value: string;
};

/**
 * One quick filter, by how it shows and by its field's kind. The kinds are a
 * closed set, so a `switch` is complete.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QuickFilter =
  | (QuickFilterBase & {
      readonly arrangement: Extract<QuickFilterArrangement, "words">;
      readonly kind: Extract<FieldKind, "choices">;
      /** Several can be current: the words are toggles, and none says "All". */
      readonly multiple: boolean;
      readonly words: readonly QuickFilterWord[];
    })
  | (QuickFilterBase & {
      readonly arrangement: Extract<QuickFilterArrangement, "button">;
      /**
       * What the panel's GET form carries beside its own controls, until
       * scripts run; null without an address.
       */
      readonly hidden: readonly HiddenField[] | null;
      /** The panel's id: focus falls back to it when no control is left. */
      readonly panelId: string;
    } & (
        | {
            readonly kind: Extract<FieldKind, "choices">;
            /** The set in words, such as "status is any of". */
            readonly legend: string;
            /** Past ten options, once scripts run: a search over them. */
            readonly search: {
              readonly id: string;
              readonly label: string;
              readonly text: string;
            } | null;
            readonly options: readonly QuickFilterOption[];
            /** Shown in place of the options, or null. */
            readonly emptyText: string | null;
            /** For a status region: loading, how many came, how many match. */
            readonly status: string;
            /** Turns any-of into none-of and back; null where it cannot. */
            readonly switch: {
              readonly id: string;
              readonly label: string;
            } | null;
          }
        | {
            readonly kind: Extract<FieldKind, "number" | "date" | "text">;
            /** How a value is typed, said once for all, or null. */
            readonly hint: string | null;
            readonly inputs: readonly QuickFilterInput[];
          }
        | {
            readonly kind: Extract<FieldKind, "presence">;
            /** Empty where the source offers no such clause. */
            readonly choices: readonly QuickFilterChoice[];
            readonly emptyText: string | null;
          }
      ));

/**
 * What `createQuickFilters` takes beside the context.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QuickFiltersConfig = {
  /**
   * The fields, in order. Without an arrangement, two to five declared values
   * show as words, and anything else as a button.
   */
  readonly fields: readonly (
    | string
    | { readonly field: string; readonly arrangement: QuickFilterArrangement }
  )[];
};

/**
 * The quick filters beside the bar: what each edit does to the query, typed
 * text that applies on Enter or on leaving, the search over many options,
 * focus after a control goes, and what is announced. The panel itself, a
 * popover, is the binding's.
 *
 * The records of `createFilterInputs` are not another reading of this: they
 * apply text as it is typed, an emptied input there removes nothing, and
 * each operator has a control of its own.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QuickFilters = Machine<
  { readonly filters: readonly QuickFilter[] } & FocusState,
  QuickFiltersConfig
> &
  FocusCommands & {
    /** A word, a checkbox, a radio or the switch was chosen. */
    readonly choose: (controlId: string) => void;
    /**
     * Text changed, in an input or in a search. `readable` is false where a
     * native date field holds a part that is no date yet: it reads as empty,
     * which is not a removal.
     */
    readonly type: (
      controlId: string,
      text: string,
      readable?: boolean,
    ) => void;
    /**
     * A key was pressed. True when it was taken: Enter applies what is typed,
     * Up and Down move through the options. Escape drops what is typed and is
     * not taken, so the panel still closes.
     */
    readonly press: (controlId: string, key: KeyPress) => boolean;
    readonly arrive: (controlId: string) => void;
    /** Focus left an input: what is typed applies. */
    readonly leave: (controlId: string) => void;
  };

/** One step of the narrow sheet's "Add filter". */
type FilterWalkStep = "closed" | "field" | "operator" | "value";

/**
 * Where "Add filter" stands: its step, and what was chosen so far, kept as the
 * walk goes back. Only its moves are shared: it serves one small sheet, so
 * each binding keeps it as plain state and draws its three lists.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FilterWalkState = {
  readonly step: FilterWalkStep;
  readonly field: string | null;
  readonly operator: PredicateOperator | null;
  readonly operands: readonly PredicateOperand[];
  /** What is typed for a typed value. */
  readonly typed: string;
  /** Why the value cannot apply, once Add tried it. */
  readonly invalid: string | null;
};
