/**
 * The query bar as data: the clauses, the entry, the suggestions and the
 * notices it shows, and the commands that move them.
 */

import type { KeyPress } from "../keyboard/index.js";
import type { FocusCommands, FocusState, Machine } from "../machine/index.js";
import type { Predicate, PredicateCondition } from "../query/index.js";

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
  /** How many filters apply, for the narrow bar's button. */
  readonly applied: number;
  /** Narrow: the entry only searches and the chips are in the sheet. */
  readonly searchOnly: boolean;
  /**
   * The id of the one control in the tab order: always one the state holds.
   * When its control goes, the bar's entry takes it.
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
     * Text changed, in the entry or in the open chip. The text it holds
     * already changes nothing.
     */
    readonly type: (entryId: string, text: string) => void;
    /**
     * A key was pressed on a control. True when the bar took it: keys of the
     * open list, Enter, Tab and Escape in an entry, Delete, Backspace, Escape
     * and any character on a chip, and the arrows between chips.
     */
    readonly press: (controlId: string, key: KeyPress) => boolean;
    /** The pointer is over an option, or left the list. */
    readonly highlight: (optionId: string | null) => void;
    readonly choose: (optionId: string) => void;
    /**
     * Edit a part of a clause. An open clause applies or is dropped first.
     * It asks for focus on the entry it opens, or on the bar's entry for the
     * search, and for none when that very entry is open already.
     */
    readonly edit: (partId: string) => void;
    readonly remove: (clauseId: string) => void;
    readonly merge: (noticeId: string) => void;
    readonly clear: () => void;
    /**
     * Focus is on a control of the bar. While a pointer is down, say it once
     * the press ended: arriving on another clause ends the one being edited,
     * and would move the pressed control from under the pointer. While `focus`
     * names a control, arriving on any other is ignored: focus is on its way.
     */
    readonly arrive: (controlId: string) => void;
    /** Focus left the bar: a complete clause applies, another is dropped. */
    readonly leave: () => void;
    readonly setSearchOnly: (searchOnly: boolean) => void;
  };
