/**
 * The query bar as data: the clauses, the entry, the suggestions and the
 * notices it shows, and the commands that move them.
 */

import type {
  QueryBarChoice,
  QueryBarDraft,
  QueryBarPart,
  QueryBarSession,
  QueryBarSessionAction,
  QueryContradiction,
  QueryBarOption as SuggestedOption,
} from "../clauses/index.js";
import type { KeyPress } from "../keyboard/index.js";
import type {
  FocusCommands,
  FocusState,
  FocusTarget,
  Machine,
  MachineScope,
} from "../machine/index.js";
import type { ProviderHost } from "../provider/index.js";
import type {
  Predicate,
  PredicateCondition,
  PredicateOperator,
} from "../query/index.js";
import type { SourceRefusal } from "../result/index.js";

/** A part of a clause that can be typed in. */
type ClausePart = "field" | "operator" | "value" | "search";

/** The words of one part of a clause: what shows, and what is spoken. */
type ClausePartWords = {
  /** The part's id, which `edit` and a `FocusTarget` name. */
  readonly id: string;
  readonly part: ClausePart;
  readonly shown: string;
  /** Set only where it differs from `shown`. */
  readonly spoken: string | null;
  /** The mark a part shows beside its words: an operator's, or a bound's. */
  readonly condition: PredicateCondition | "range" | null;
};

/** The text field inside a chip. */
type QueryBarEntry = {
  readonly id: string;
  readonly part: ClausePart;
  /** It stands after this many of the clause's parts. */
  readonly position: number;
  readonly label: string;
  readonly value: string;
  /** The format in words, such as "Number, in MiB or GiB". */
  readonly format: string | null;
  /** A pattern shown behind the text, such as "YYYY-MM-DD". */
  readonly template: string | null;
  readonly suffix: string | null;
  readonly fault: string | null;
};

/**
 * One chip of the query, with every word it needs. A field's lower and upper
 * bound read as one chip.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarClause = {
  /** Stable while the query keeps the clause. */
  readonly id: string;
  /** "draft" is one being built: it applies nothing yet. */
  readonly kind: "filter" | "range" | "search" | "refused" | "draft";
  /** The whole clause in words: the chip's name. */
  readonly label: string;
  /** The id of its remove control. */
  readonly removeId: string;
  readonly removeLabel: string;
  /** Where removing it leads, until scripts run; null without an address. */
  readonly removeHref: string | null;
  /** Why the source refused it, or null. */
  readonly refusal: string | null;
  /** What shows, in order. A refused clause has one part nobody can edit. */
  readonly parts: readonly ClausePartWords[];
  /** The field to type in, while one of its parts is edited. */
  readonly entry: QueryBarEntry | null;
};

/** One suggestion. */
type QueryBarOption = {
  readonly id: string;
  readonly label: string;
  readonly hint: string | null;
  /** The clause holds it already. */
  readonly current: boolean;
};

/** One line below the field: a fault, a refusal, or clauses that conflict. */
type QueryBarNotice = {
  readonly id: string;
  readonly severity: "error" | "warning";
  readonly text: string;
  /** Set where `merge(id)` would resolve it. */
  readonly mergeLabel: string | null;
  /** Where merging leads, until scripts run; null without an address. */
  readonly mergeHref: string | null;
};

/** The options a list shows, and which one is highlighted. */
type ListedOptions = {
  readonly options: readonly QueryBarOption[];
  /** One of `options`, never the one the clause holds already. */
  readonly highlighted: string | null;
  /** A line below them, such as "Space adds another value", or null. */
  readonly footer: string | null;
};

/**
 * The list under the entry that has focus. Its status is one of four, so no
 * two can hold at once. "loading" may show options too: a field's presets
 * are known before the server lists its values.
 */
type QueryBarSuggestions =
  | { readonly status: "closed" }
  | ({ readonly status: "loading"; readonly text: string } & ListedOptions)
  | {
      readonly status: "empty";
      readonly text: string;
      readonly footer: string | null;
    }
  | ({ readonly status: "open" } & ListedOptions);

/**
 * A named value of one field, such as "Last 7 days", resolved when chosen.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarPreset = {
  readonly label: string;
  readonly resolve: () => Pick<Predicate, "operator" | "operands">;
};

/**
 * What `createQueryBar` takes beside the context.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarConfig = {
  readonly presets?: Readonly<Record<string, readonly QueryBarPreset[]>>;
};

/**
 * Everything the bar shows, as data. It holds no copy of the query: the
 * clauses are read from the store each time.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarState = {
  readonly clauses: readonly QueryBarClause[];
  /**
   * What is typed in the bar's own entry. Until scripts run, the search that
   * applies: a plain input submits it.
   */
  readonly text: string;
  readonly suggestions: QueryBarSuggestions;
  readonly notices: readonly QueryBarNotice[];
  /** Whether there is anything to clear. */
  readonly clearable: boolean;
  /** Where clearing leads, until scripts run; null without an address. */
  readonly clearHref: string | null;
  /**
   * Where clearing the filters alone leads, the search kept, as the narrow
   * bar's sheet does, until scripts run; null without an address.
   */
  readonly clearFiltersHref: string | null;
  /** How many filters apply, for the narrow bar's button. */
  readonly applied: number;
  /** Narrow: the entry only searches and the chips are in the sheet. */
  readonly searchOnly: boolean;
  /**
   * The id of the one control in the tab order: always one the state holds, or
   * `"entry"`, the id of the bar's own entry, which takes it when its control
   * goes.
   */
  readonly tabStop: string;
} & FocusState;

/**
 * The query bar without its elements: editing a clause, its suggestions,
 * keys, focus after a commit or a removal, and what is announced.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBar = Machine<QueryBarState, QueryBarConfig> &
  FocusCommands & {
    /**
     * Text changed, in the bar's own entry, whose id is `"entry"`, or in the
     * open chip's, whose id is its clause's `entry.id`. The text it holds
     * already changes nothing. Any other id throws.
     */
    readonly type: (entryId: string, text: string) => void;
    /**
     * A key was pressed on a control. True when the bar took it: keys of the
     * open list, Enter, Tab and Escape in an entry, Delete, Backspace, Escape
     * and any character on a chip, and the arrows between chips. An id that
     * stands no more is not taken: a control can go before its event is told.
     */
    readonly press: (controlId: string, key: KeyPress) => boolean;
    /** The pointer is over an option, or left the list. */
    readonly highlight: (optionId: string | null) => void;
    /** An option was chosen. An id the list does not show throws. */
    readonly choose: (optionId: string) => void;
    /**
     * Edit a part of a clause. An open clause applies or is dropped first.
     * It asks for focus on that part's entry, open already or not, or on the
     * bar's entry for the search. An id that stands no more throws.
     */
    readonly edit: (partId: string) => void;
    /** Remove a clause, by its id. One that stands no more throws. */
    readonly remove: (clauseId: string) => void;
    /**
     * Merge the clauses a notice is about. `focus` asks for the merged one,
     * for a press by keyboard: a mouse press leaves focus where it was.
     * A notice that is gone changes nothing.
     */
    readonly merge: (noticeId: string) => void;
    readonly clear: () => void;
    /**
     * Focus is on a control of the bar. While a pointer is down, say it after
     * the click that ends the press, which comes after `pointerup`: arriving on
     * another clause ends the one being edited, and would move the pressed
     * control from under the pointer. While `focus` names a control, arriving
     * on any other is ignored: focus is on its way. An id that stands no more
     * ends no clause: a control can go before its event is told.
     */
    readonly arrive: (controlId: string) => void;
    /**
     * Focus left the bar: a complete clause applies, another is dropped. While
     * a pointer is down, say it after the click that ends the press, which
     * comes after `pointerup`: a press on an option takes focus from the entry
     * first, and the list would close before the option is chosen.
     *
     * A request for focus already waiting is kept: a control that a command
     * removes can report the loss of focus before the request is handled.
     *
     * From then until the next `arrive`, a change made elsewhere on the page
     * asks for no focus, even where it takes the bar's tab stop away. The
     * bar's own commands still do.
     */
    readonly leave: () => void;
    readonly setSearchOnly: (searchOnly: boolean) => void;
  };

/** A clause on one field, being built or edited. */
export type PredicateDraft = Extract<
  QueryBarDraft,
  { readonly kind: "predicate" }
>;

/** The open clause as its chip shows it. */
export type OpenClause = {
  readonly draft: QueryBarDraft;
  readonly part: QueryBarPart;
  readonly typed: string;
  readonly invalid: string | null;
};

/**
 * How a commit came about, which decides where focus goes after it: Enter
 * keeps it in the chip, Tab and Shift+Tab move it out of the bar in their
 * direction, and blur leaves it where it went.
 */
export type CommitWay = "enter" | "forward" | "backward" | "blur";

/**
 * What asks for focus, by the chip's item and part: read as a `FocusTarget`
 * from the clauses as they then stand.
 */
export type FocusWish =
  | { readonly kind: "item"; readonly item: string }
  | {
      readonly kind: "part";
      readonly item: string;
      readonly part: QueryBarPart;
      readonly operator: PredicateOperator | null;
    }
  | Extract<FocusTarget, { readonly kind: "beyond" }>;

/** Which entry the list hangs under, and what the reader did to it. */
export type ListFocus = {
  /** The entry that has focus; null for neither. */
  readonly at: "entry" | "edit" | null;
  /** Escape closed it; typing or Down opens it again. */
  readonly isDismissed: boolean;
  /** The option highlighted, by id. */
  readonly highlighted: string | null;
};

/** What every piece of the bar reads the query, the words and the voice from. */
export type QueryBarScope = Omit<MachineScope, "update"> & {
  readonly host: Pick<
    ProviderHost,
    "transitions" | "navigation" | "clearRefused"
  >;
  readonly readPresets: (field: string) => readonly QueryBarPreset[];
  readonly listOffered: (field: string) => readonly PredicateOperator[];
  readonly listContradictions: () => readonly QueryContradiction[];
  readonly update: Machine<QueryBarState, QueryBarConfig>["update"];
};

/** The bar's edit under way: the session, its list and what asks for focus. */
export type EditSession = {
  readonly read: () => QueryBarSession;
  readonly readOpen: () => OpenClause | null;
  readonly readList: () => ListFocus;
  readonly readWish: () => FocusWish | null;
  /** Move the session; what takes focus follows from the move alone. */
  readonly dispatch: (action: QueryBarSessionAction) => void;
  readonly moveList: (next: Partial<ListFocus>) => void;
  readonly closeList: () => void;
  readonly wish: (next: FocusWish | null) => void;
  /** The request was handled: ask no more. */
  readonly settleFocus: () => void;
  /** Whether the reader typed in the bar's entry. */
  readonly isTouched: () => boolean;
  /** Narrow: the entry only searches and the chips are in the sheet. */
  readonly isSearchOnly: () => boolean;
  readonly setSearchOnly: (searchOnly: boolean) => void;
};

/** The suggestions under the entry that has focus. */
export type SuggestionList = {
  readonly read: () => QueryBarState["suggestions"];
  readonly listOptions: () => readonly SuggestedOption[];
  readonly findHighlighted: () => SuggestedOption | undefined;
  /** Whether the open part takes one of its field's values. */
  readonly isListedValue: () => boolean;
  /** One key on a text field, for its list. True when the list took it. */
  readonly press: (
    at: "entry" | "edit",
    key: KeyPress,
    onChoose: (choice: QueryBarChoice) => void,
  ) => boolean;
};

/** The open clause: how it is written, ended and moved through. */
export type ClauseEdit = {
  readonly openPart: (draft: PredicateDraft, part: QueryBarPart) => void;
  /** Open the value part with this typed, ready to replace what it holds. */
  readonly openValue: (draft: PredicateDraft, typed: string) => void;
  readonly choose: (choice: QueryBarChoice) => void;
  /** Whether it holds all it needs to apply, its held values included. */
  readonly isComplete: (draft: PredicateDraft) => boolean;
  readonly commit: (draft: PredicateDraft, way: CommitWay) => void;
  /** Drop the open clause: what applied stands. */
  readonly cancel: () => void;
  /** End the open clause as blur does: a complete one applies. */
  readonly end: (config?: { readonly takesHighlighted: boolean }) => void;
  /** The open clause with what is typed read into it, or why it cannot be. */
  readonly readTyped: (
    draft: PredicateDraft,
    part: QueryBarPart,
    typed: string,
  ) => PredicateDraft | { readonly reason: string };
  readonly write: (draft: PredicateDraft) => readonly SourceRefusal[];
  readonly markInvalid: (reason: string) => void;
  /** The operator a whole typed symbol settles, or null. */
  readonly settleOperator: (
    draft: PredicateDraft,
    typed: string,
  ) => PredicateDraft | null;
  /** Type in the open part; a whole symbol moves on to the value. */
  readonly typePart: (text: string) => void;
};

/** What the chips' controls do, whichever clause is open. */
export type ChipCommands = {
  readonly edit: (part: LocatedPart) => void;
  readonly remove: (clauseId: string) => void;
  readonly merge: (noticeId: string) => void;
  readonly clear: () => void;
};

/** A clause's part, with the clause it belongs to. */
export type LocatedPart = {
  readonly clause: QueryBarClause;
  readonly part: ClausePartWords;
};

/** Which of the bar's controls an id names. */
export type LocatedControl =
  | { readonly kind: "entry" }
  | ({ readonly kind: "part" } & LocatedPart)
  | { readonly kind: "edit" | "remove"; readonly clause: QueryBarClause }
  | { readonly kind: "other" };

/** The bar as its state shows it, and where its controls stand. */
export type QueryBarView = {
  readonly read: () => QueryBarState;
  readonly listClauses: () => readonly QueryBarClause[];
  readonly locate: (controlId: string) => LocatedControl;
  /** A session's item as the control it stands on, or null when it is gone. */
  readonly findControl: (item: string) => string | null;
  readonly resolveFocus: (
    clauses: readonly QueryBarClause[],
  ) => FocusTarget | null;
};

/** The pieces a query bar is made of. */
export type QueryBarParts = {
  readonly scope: QueryBarScope;
  readonly editing: EditSession;
  readonly list: SuggestionList;
  readonly clause: ClauseEdit;
  readonly chips: ChipCommands;
  readonly view: QueryBarView;
};
