/**
 * The narrow query bar's sheet as data: the clauses that apply, how many
 * records they find, and the walk that adds one filter, a step at a time.
 */

import type { QueryBarOption } from "../clauses/index.js";
import type { KeyPress } from "../keyboard/index.js";
import type { FocusCommands, FocusState, Machine } from "../machine/index.js";
import type { PredicateOperand, PredicateOperator } from "../query/index.js";
import type { QueryBar, QueryBarState } from "../queryBar/index.js";

/** One option of a step. */
type SheetOption = {
  readonly id: string;
  readonly label: string;
  /** A secondary word, such as an operator's symbol or a value's count. */
  readonly hint: string | null;
  /** The label and the hint in one: the option's whole name. */
  readonly name: string;
  readonly selected: boolean;
};

/** A step that chooses from a list. */
type SheetList = {
  readonly kind: "list";
  /** The list's own id, which takes focus while there is no option. */
  readonly id: string;
  /** Several can be selected, each toggled: every option says whether it is. */
  readonly multiple: boolean;
  readonly options: readonly SheetOption[];
  /** The server's options are on their way. */
  readonly loading: boolean;
  /** Why there is no option, or null where there is one. */
  readonly emptyText: string | null;
  /** The id of the one option in the tab order, or the list's own. */
  readonly tabStop: string;
};

/** A step that takes a typed value. */
type SheetInput = {
  readonly kind: "input";
  readonly id: string;
  readonly inputLabel: string;
  readonly value: string;
  /** The format in words, such as "Number, in MiB or GiB". */
  readonly format: string | null;
  /** A pattern shown behind the text, such as "YYYY-MM-DD". */
  readonly template: string | null;
};

/** One step of "Add filter". */
type FilterWalkStep = "closed" | "field" | "operator" | "value";

/**
 * "Add filter" as it shows: the button that starts it while it is closed, or
 * one of its steps. The value is the last step, and the one `add` completes.
 */
export type SheetWalk =
  | {
      readonly step: Extract<FilterWalkStep, "closed">;
      /** The id of the button that starts it. */
      readonly id: string;
    }
  | ({
      readonly step: Exclude<FilterWalkStep, "closed">;
      /** What to do now, such as "Choose a field". It names the list. */
      readonly label: string;
      /** Why the filter cannot be added, once it was tried, or null. */
      readonly fault: string | null;
    } & (SheetList | SheetInput));

/**
 * Everything the sheet shows, as data. Its summary button counts what applies
 * by the `applied` of the bar's own state.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarSheetState = Pick<QueryBarState, "clauses"> & {
  /**
   * Where clearing the filters leads, the search kept, until scripts run; null
   * without an address.
   */
  readonly clearHref: string | null;
  /** What the button that closes it says, such as "Show 12 results". */
  readonly resultsLabel: string;
  readonly walk: SheetWalk;
  /**
   * The id of what holds the filters form: focus goes to its first control
   * once no chip is left.
   */
  readonly filtersId: string;
} & FocusState;

/**
 * What `createQueryBarSheet` takes beside the context.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarSheetConfig = {
  /** The bar whose clauses the sheet shows and removes. */
  readonly bar: Pick<QueryBar, "state" | "observe" | "remove">;
};

/**
 * The sheet a narrow query bar shows its chips and filters in: removing and
 * clearing what applies, adding a filter step by step, where focus goes after
 * each, and what is announced. The modal dialog is the binding's, and so is
 * the filters form inside it.
 *
 * Hand over the dialog's own announcer while it is open: the page's region
 * cannot be heard then. What the bar says and what the sheet says of one
 * result replace each other, so only the last is said.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarSheet = Machine<QueryBarSheetState> &
  FocusCommands & {
    /**
     * The dialog opened or closed, by its buttons or by the platform. While it
     * is open, each change that is not the sheet's own, such as the filters
     * form's, says the count it brings. Closing drops the filter being built.
     */
    readonly setOpen: (open: boolean) => void;
    /** Remove a clause, by its id. One that stands no more throws. */
    readonly remove: (clauseId: string) => void;
    /** Clear every filter, and keep the search. */
    readonly clear: () => void;
    /** Start "Add filter" at its first step. */
    readonly startWalk: () => void;
    /** Go back a step; from the first, leave the walk. */
    readonly goBack: () => void;
    /**
     * An option was chosen: the walk moves on, or a value is toggled. An id
     * that stands no more changes nothing.
     */
    readonly choose: (optionId: string) => void;
    /** Text changed in the walk's input. */
    readonly type: (text: string) => void;
    /** Add the filter, or say why it cannot be. */
    readonly add: () => void;
    /**
     * The platform asks the dialog to close, as the back gesture does. True
     * where the walk was open and closed in its place: keep the dialog.
     */
    readonly cancel: () => boolean;
    /**
     * A key was pressed on a control of the walk, or on what carries no id of
     * the state's. True when it was taken: Escape leaves the walk, Up, Down,
     * Home and End move through the options, Enter and Space choose one, and
     * Enter adds what is typed.
     */
    readonly press: (controlId: string, key: KeyPress) => boolean;
    /**
     * Focus is on a control. While it is on the step's list, `focus` asks for
     * the option that takes the place of one that goes; on any other id, for
     * none.
     */
    readonly arrive: (controlId: string) => void;
    /** Focus left the sheet. */
    readonly leave: () => void;
  };

/**
 * Where "Add filter" stands: its step, and what was chosen so far, kept as the
 * walk goes back.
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

/** Everything that moves the "Add filter" walk. */
export type FilterWalkAction =
  | { readonly type: "open" }
  | { readonly type: "chooseField"; readonly field: string }
  | { readonly type: "chooseOperator"; readonly operator: PredicateOperator }
  | { readonly type: "toggleValue"; readonly operand: PredicateOperand }
  | { readonly type: "type"; readonly text: string }
  | { readonly type: "invalid"; readonly reason: string }
  | { readonly type: "back" }
  | { readonly type: "leave" };

/** One option of the walk's step, by the id of its control. */
export type WalkOption = {
  readonly id: string;
  readonly option: QueryBarOption;
  readonly selected: boolean;
};

/** The one control of a step's list that Tab reaches. */
export type OptionStop = {
  /** Its id: an option's, or the list's own while there is none. */
  readonly read: () => string;
  /** The step opened: rest on the option chosen there, or the first. */
  readonly enter: () => void;
  /** Move by a key pressed on an option. False when it moves nothing. */
  readonly move: (controlId: string, key: string) => boolean;
  /** Focus is on this control, or on none of the sheet's. */
  readonly arrive: (controlId: string | null) => void;
  /** Take in the options that came and went. */
  readonly follow: () => void;
  /** The list closed. */
  readonly drop: () => void;
};

/** "Add filter" at work: how it shows, and what moves it. */
export type FilterWalk = Pick<
  QueryBarSheet,
  "startWalk" | "goBack" | "choose" | "type" | "add" | "cancel" | "press"
> & {
  readonly read: () => SheetWalk;
  readonly arrive: OptionStop["arrive"];
  /** Take in a new result: the options it brings, and those it takes away. */
  readonly follow: () => void;
  /** Close it with the sheet: focus goes nowhere. */
  readonly drop: () => void;
};
