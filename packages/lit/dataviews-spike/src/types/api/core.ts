/**
 * The types the core gains so that React shrinks and Lit and Svelte stay
 * thin. DVB6 lands this module before any behaviour.
 *
 * It compiles against `@canonical/dataviews-core` at 027448f52e
 * (pragma-web#1800). Nothing here is built yet.
 *
 * How to read it:
 * - "Used by" names who writes the name in their code: React, Lit, Svelte or
 *   an application. "React today" is what plays the part now.
 * - Exported means public. A type without `export` is a member of an exported
 *   one: read it by indexing, such as `QueryBarState["notices"][number]`.
 *   That is D86, as ruled.
 * - The names are those after DVB14, the clean-up of React's API that the
 *   owner approved on 2026-12-22: `store.selection`, `store.result`, one
 *   table and one pagination part. The grouping commands stay as they are,
 *   marked work in progress, so nothing here touches them.
 * - `[D87]` and `[D91]` mark what changes if the owner rules another option
 *   than the recommended one. The other questions are answered.
 * - `[DVBn]` is the task that builds the behaviour.
 *
 * What every machine promises, on state, time and changing words, is said
 * once, on `Machine` in section 2.
 */

import type {
  AnswerState,
  Collection,
  DataViewsMessages,
  DataViewsProvider,
  DisplayStatus,
  FieldKind,
  FieldNameOf,
  Predicate,
  PredicateCondition,
  PredicateOperand,
  PredicateOperator,
  Query,
  QueryGroup,
  ReadonlyChannel,
  ResetConfig,
  ResultWindow,
  RowRecord,
  SchemaFieldDefinition,
  SelectionState,
  SortDirection,
  SortTerm,
  Source,
  SourceCapabilities,
  SourcePage,
  ViewCommandState,
  ViewPresentation,
  VisitGroup,
} from "@canonical/dataviews-core";
import type {
  ColumnLayoutState,
  ColumnSizing,
  DeclaredColumn,
  GridInteraction,
  GridInteractionState,
  QueryCommand,
  ResolvedLabels,
  SizingBounds,
} from "@canonical/dataviews-core/bindings";

// ───────────────────────────────────────────────────────────────────────────
// 1. The root: what an application imports
// ───────────────────────────────────────────────────────────────────────────

/** What every loaded answer says: the question it answers. */
type LoadedQuestion = { readonly query: Query };

/**
 * One answer somebody else loaded: a page, or why there is none. Plain data,
 * so a server can return it.
 *
 * Used by: applications, as the return type of a loader.
 * React today: nothing; an application writes its own source. [DVB10]
 */
export type LoadedAnswer<TRow extends object = RowRecord> =
  | (LoadedQuestion & { readonly page: SourcePage<TRow> })
  | (LoadedQuestion & { readonly failure: string });

/**
 * What `createLoadedSource` takes.
 *
 * Used by: applications, and the SvelteKit entry.
 * React today: nothing. [DVB10]
 */
export type LoadedSourceConfig<TRow extends object = RowRecord> = {
  /** The first answer, so the server and hydration draw it without a request. */
  readonly loaded: LoadedAnswer<TRow>;
} & (
  | {
      /** What the loader can do with a query; the rest is refused. */
      readonly capabilities: SourceCapabilities;
      /**
       * Run the loader again, on every `provider.refresh()`, and settle when
       * it ended: a refresh nobody answered by then ends too, with the page
       * held if it answers the same query, else with a failure that names
       * both. Left out, a refresh answers with the page held.
       */
      readonly reload?: (() => Promise<unknown>) | undefined;
      readonly source?: undefined;
    }
  | {
      /**
       * Asked for every other query, and for a refresh. Once it was asked for
       * anything, the first answer is dropped: this source knows better.
       */
      readonly source: Source<TRow>;
      readonly capabilities?: undefined;
      readonly reload?: undefined;
    }
);

/**
 * A source over answers the application loads, from a server's `load`, a
 * router's loader or its own fetch. An answer is for a request when their
 * queries have one key, so the order of the filters does not matter. The
 * query to hand over is the one the loader was asked, before it corrected a
 * page past the last one.
 *
 * Used by: applications; `accept` is also called by the SvelteKit entry.
 * React today: nothing. [DVB10]
 */
export type LoadedSource<TRow extends object = RowRecord> = Source<TRow> & {
  /** Hand over the next answer; whoever waits for its query is answered. */
  readonly accept: (answer: LoadedAnswer<TRow>) => void;
};

/** Create a source over answers somebody else loads. */
export declare function createLoadedSource<TRow extends object = RowRecord>(
  config: LoadedSourceConfig<TRow>,
): LoadedSource<TRow>;

/**
 * One string that names a query: its slice in canonical order, and its
 * window. It exists inside the core today and becomes public.
 *
 * Used by: applications, as the key of a cache or a prefetch.
 * React today: internal to `createQuerySource`. [DVB10]
 */
export declare function spellQueryKey(query: Query): string;

/**
 * What the reader selected, and the commands that change it. One level less
 * than today: `store.visit.selection.toggle(id)` becomes
 * `store.selection.toggle(id)`, and its state is the selection itself.
 *
 * Used by: applications, through `store.selection`; every binding.
 * React today: `VisitGroup` and `VisitState`. [DVB14]
 */
export type SelectionGroup = VisitGroup["selection"] & {
  readonly state: ReadonlyChannel<SelectionState>;
};

/**
 * What the source answered.
 *
 * Used by: applications, through `store.result`; every binding.
 * React today: `AnswerGroup`, whose state is `AnswerState`. [DVB14]
 */
export type ResultGroup<TRow extends object = RowRecord> = {
  readonly state: ReadonlyChannel<ResultGroupState<TRow>>;
};

/**
 * The state of `store.result`. The core already has a `ResultState`, which is
 * a member of this one, so the member is renamed: `state.get().outcome`, not
 * `store.result.state.get().result`. Provisional: owner question 2.
 *
 * Used by: applications that select from `store.result.state`.
 * React today: `AnswerState`, with the member `result`. [DVB14]
 */
export type ResultGroupState<TRow extends object = RowRecord> = Omit<
  AnswerState<TRow>,
  "result"
> & { readonly outcome: AnswerState<TRow>["result"] };

/**
 * Members added to types the root already exports. DVB6 writes each into the
 * type named; these aliases exist only to show them.
 */
export type ChangedMembers<TRow extends object = RowRecord> = {
  /** Whether `provider.refresh()` asked, rather than a new query. [DVB10] */
  readonly SourceRequest: { readonly refresh: boolean };
  /**
   * What `createQuerySource` returns gains `readDelivery`: the page the
   * client's cache already holds, or null, and never a fetch. `Source` has the
   * member already, so no type changes. [DVB10]
   */
  readonly QuerySource: Required<Pick<Source<TRow>, "readDelivery">>;
  readonly InitialState: {
    /**
     * The arrangement to draw until the persistor's first read lands, such as
     * one a server read from a cookie. Not proposed if the owner says no to
     * preferences the server can read. [DVB10]
     */
    readonly preferences?: ViewPresentation | undefined;
  };
  /** `visit` and `answer` leave. */
  readonly DataViewsStore: {
    /** Where a reset lands, as an href; null without an address. [DVB14] */
    readonly spellResetHref: (config?: ResetConfig) => string | null;
    /** Was `visit`, whose `selection` was its only member. [DVB14] */
    readonly selection: SelectionGroup;
    /** Was `answer`. [DVB14] */
    readonly result: ResultGroup<TRow>;
  };
};

// ───────────────────────────────────────────────────────────────────────────
// 2. ./bindings: what every machine takes, and what it says
// ───────────────────────────────────────────────────────────────────────────

/**
 * What every machine below is built from: the provider, and the root's words.
 * A machine reads the provider's host itself, so no binding does. [D87]
 *
 * Used by: React, Lit, Svelte, once in each root.
 * React today: the context value of `DataViews`. [DVB6]
 *
 * A table or a pagination given its own `provider` builds a context of its
 * own; without one it takes the root's. With neither, React throws; a binding
 * whose provider may arrive later decides that for itself. [DVB14]
 */
export type BindingContext<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
  TWords = string,
> = {
  readonly provider: DataViewsProvider<TFields, TRow>;
  readonly messages: DataViewsMessages;
  readonly names: ResolvedLabels;
  /**
   * Who speaks for the part. A machine reads it as it speaks, so a part that
   * opens a modal dialog hands over the dialog's own with `update`, since the
   * page's region cannot be heard meanwhile, and gives the page's back after.
   */
  readonly announcer: Pick<Announcer<TWords>, "announce">;
};

/** The words a machine is given, which can change under it. */
type MachineWords<TWords = string> = Pick<
  BindingContext<readonly SchemaFieldDefinition[], RowRecord, TWords>,
  "messages" | "names" | "announcer"
>;

/**
 * The shape and the rules of every machine: `createX(context, config)`.
 *
 * 1. **What did not change keeps its identity.** A state holds the same
 *    object for every member whose content is the same, down to one clause or
 *    one option, so a component that compares by identity redraws alone. A
 *    change that leaves the whole state the same publishes nothing: sorting,
 *    a refresh and a selected row never wake the query bar. A column, which
 *    may hold a framework's own objects, is compared by identity.
 * 2. **One command is one publication,** whatever it moved.
 * 3. **`observe()` reads first.** Building a machine subscribes to nothing.
 *    Observing it subscribes, then reads what moved while nobody observed,
 *    and publishes if anything did. What was missed is shown, not announced.
 * 4. **A second observer shares the first's subscriptions:** nothing is
 *    published or said twice, and the last one to stop ends them. An edit
 *    under way is kept from stop to start, unless its clause left meanwhile.
 *    Words that still waited for a result when the last one stopped are
 *    never said.
 * 5. **Links are for a page without scripts.** Every `href` of a control that
 *    becomes a button is null once the machine was observed, so a binding
 *    draws a link where there is one, and a button otherwise.
 * 6. **Words and configuration are followed** with `update`. It keeps the
 *    edit under way, and by rule 1 handing over the same content again, as a
 *    React render does, costs nothing.
 *
 * React reads `state` with `useSyncExternalStore`, Svelte with
 * `createSubscriber`, Lit with a controller.
 *
 * Used by: React, Lit, Svelte, in the one adapter each writes.
 * React today: hooks, each with rules of its own. [DVB6]
 */
export type Machine<
  TState,
  TConfig extends object = object,
  TWords = string,
> = {
  readonly state: ReadonlyChannel<TState>;
  /** Start, on mount. Its answer stops this observer, once. */
  readonly observe: () => () => void;
  /** Take new words, or a new configuration. */
  readonly update: (next: Partial<MachineWords<TWords> & TConfig>) => void;
};

/** What a machine that moves focus adds. */
type FocusState = { readonly focus: FocusTarget | null };
type FocusCommands = {
  /** The request was handled, whether or not focus moved: do not repeat it. */
  readonly focused: () => void;
};

/** What an outcome stands for: a later one under it replaces one waiting. */
type AnnouncerTopic = "ordering" | "sort-refusal";

/** What was said in one moment. */
type Announcement<TWords> = {
  readonly id: number;
  readonly words: readonly (TWords | string)[];
};

/**
 * One root's announcer without its live region: what to say, joined within a
 * moment and cleared after it was read. The binding draws `state`.
 * It always takes text, which is all a machine says; React adds nodes, since
 * a column's heading may be one.
 *
 * Used by: React, Lit, Svelte.
 * React today: `common/Announcer` and `useAnnouncer`. [DVB7]
 */
export type Announcer<TWords = string> = {
  readonly state: ReadonlyChannel<readonly Announcement<TWords>[]>;
  readonly announce: (words: TWords | string, topic?: AnnouncerTopic) => void;
  /** Its stop drops what waits, what shows, and every timer. */
  readonly observe: () => () => void;
};

/** Create an announcer; `latestOnly` for a modal dialog's own region. */
export declare function createAnnouncer<TWords = string>(config?: {
  readonly latestOnly?: boolean | undefined;
}): Announcer<TWords>;

/**
 * Where focus goes after a command. The core says where; one helper in each
 * binding moves it, and only while focus is in the part or was lost.
 * The core never reads `document.activeElement` or `contains`, which both miss
 * a shadow root: the binding tells it that focus arrived or left.
 * Null while nothing asks.
 *
 * Used by: React, Lit, Svelte, in that one helper.
 * React today: `.focus()` in 28 files, several through hooks of their own. [DVB7, DVB9]
 */
export type FocusTarget =
  /** A control, by the id its machine gives it. */
  | { readonly kind: "control"; readonly id: string }
  /** The first of these still on the page and enabled. */
  | { readonly kind: "first"; readonly ids: readonly string[] }
  /** The next tab stop past the part, in that direction. */
  | { readonly kind: "beyond"; readonly direction: "forward" | "backward" };

/** Which way the text runs where something happened. */
type TextDirection = "ltr" | "rtl";

/**
 * A key, without its DOM event. Every member but the last must be said: a
 * machine that is not told of Ctrl takes Ctrl+C for a letter.
 *
 * Used by: React, Lit, Svelte, through `readKeyPress`.
 * React today: the events themselves. [DVB6]
 */
export type KeyPress = {
  readonly key: string;
  readonly shift: boolean;
  /** Ctrl, Meta or Alt was held: the key is a command, not a character. */
  readonly modified: boolean;
  /** An input method is composing: its keys confirm its candidate. */
  readonly composing: boolean;
  /**
   * Where the caret is in the text: "both" in an empty one, "inside" where a
   * left or right arrow still moves it. Null on a control without text.
   */
  readonly caret: "start" | "end" | "both" | "inside" | null;
  /** For the left and right arrows; "ltr" when left out. */
  readonly direction?: TextDirection | undefined;
};

/**
 * Read a key from the platform's event, and the caret from the field it was
 * pressed in, or null on a control without text. It reads plain members, so
 * the core needs no DOM.
 *
 * Used by: React, Lit, Svelte.
 * React today: three handlers, each with its own reading. [DVB6]
 */
export declare function readKeyPress(
  event: {
    readonly key: string;
    readonly shiftKey: boolean;
    readonly ctrlKey: boolean;
    readonly metaKey: boolean;
    readonly altKey: boolean;
    readonly isComposing: boolean;
  },
  field: {
    readonly value: string;
    readonly selectionStart: number | null;
    readonly selectionEnd: number | null;
  } | null,
): KeyPress;

/**
 * Where a key moves the one tab stop of a group, or null when the key is not
 * the group's or there is nothing that way. It knows ids only: the binding
 * finds the elements, in shadow roots too, and moves the focus. The query bar
 * does this itself, in `press`.
 *
 * Used by: React, Lit, Svelte, in groups outside the bar.
 * React today: `common/Roving`, less its elements. [DVB9]
 */
export declare function moveRovingStop(
  items: readonly string[],
  active: string,
  key: KeyPress,
): string | null;

// ───────────────────────────────────────────────────────────────────────────
// 3. The query bar
// ───────────────────────────────────────────────────────────────────────────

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

/**
 * One chip of the query, with every word it needs. A field's lower and upper
 * bound read as one chip.
 *
 * Used by: React, Lit, Svelte, as the chip component's own property.
 * React today: `QueryClause`, `listChipClauses`, `speakChip` and what four
 * chip components derive. [DVB9]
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
 * Used by: applications, through each binding's query bar properties.
 * React today: `DataViewsQueryBarPreset`, the same shape. [DVB9]
 */
export type QueryBarPreset = {
  readonly label: string;
  readonly resolve: () => Pick<Predicate, "operator" | "operands">;
};

/**
 * What `createQueryBar` takes beside the context.
 *
 * Used by: React, Lit, Svelte.
 * React today: the `presets` prop. [DVB9]
 */
export type QueryBarConfig = {
  readonly presets?: Readonly<Record<string, readonly QueryBarPreset[]>>;
};

/**
 * Everything the bar shows, as data. It holds no copy of the query: the
 * clauses are read from the store each time.
 *
 * Used by: React, Lit, Svelte.
 * React today: the session of `useQueryBarSession` and what
 * `DataViewsQueryBar` derives on each render. [DVB9]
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
 * Used by: React, Lit, Svelte.
 * React today: `DataViewsQueryBar.tsx`, 1,934 lines. [DVB9]
 */
export type QueryBar = Machine<QueryBarState, QueryBarConfig> &
  FocusCommands & {
    /** Text changed, in the entry or in the open chip. */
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

/** Create the query bar of one root. */
export declare function createQueryBar<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(context: BindingContext<TFields, TRow>, config?: QueryBarConfig): QueryBar;

// ───────────────────────────────────────────────────────────────────────────
// 4. Quick filters
// ───────────────────────────────────────────────────────────────────────────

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
 * One quick filter, by how it shows and by its field's kind.
 *
 * Used by: React, Lit, Svelte, as the property of each filter's component.
 * React today: what `QuickFilter`, `ChoicesPanel`, `BoundsPanel`,
 * `TextPanel`, `PresencePanel` and `TypedInput` each derive. [DVB9]
 * The kinds are a closed set, so a `switch` is complete. [D91]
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
 * Used by: React, Lit, Svelte; an application writes `fields`.
 * React today: the `quickFilters` prop, the same shape. [DVB9]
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
 * `DataViewsFilters` is not another drawing of this: it applies text as it is
 * typed, an emptied input there removes nothing, and each operator has a
 * control of its own. Its editing is in the core already, as
 * `createFilterInputs`, and stays that.
 *
 * Used by: React, Lit, Svelte.
 * React today: `QuickFilter` and four panels. [DVB9]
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

/** Create the quick filters of one bar. */
export declare function createQuickFilters<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: BindingContext<TFields, TRow>,
  config: QuickFiltersConfig,
): QuickFilters;

/** One step of the narrow sheet's "Add filter". */
type FilterWalkStep = "closed" | "field" | "operator" | "value";

/**
 * Where "Add filter" stands: its step, and what was chosen so far, kept as the
 * walk goes back. Only its moves are shared: it serves one small sheet, so
 * each binding keeps it as plain state and draws its three lists.
 *
 * Used by: React, Lit, Svelte.
 * React today: `WalkState`, `WalkAction` and the reducer in `useWalk`. [DVB9]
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

/** Move the walk; `state` left out starts it closed. */
export declare function reduceFilterWalk(
  state: FilterWalkState | undefined,
  action:
    | { readonly type: "open" }
    | { readonly type: "chooseField"; readonly field: string }
    | { readonly type: "chooseOperator"; readonly operator: PredicateOperator }
    | { readonly type: "toggleValue"; readonly operand: PredicateOperand }
    | { readonly type: "type"; readonly text: string }
    | { readonly type: "invalid"; readonly reason: string }
    | { readonly type: "back" }
    | { readonly type: "leave" },
): FilterWalkState;

// ───────────────────────────────────────────────────────────────────────────
// 5. The table
// ───────────────────────────────────────────────────────────────────────────

/** A change to the ordering, by field. */
type SortChange =
  /** What activating a heading does. */
  | {
      readonly kind: "cycle";
      readonly field: string;
      /** Shift was held: keep the other terms. */
      readonly additive?: boolean | undefined;
    }
  | {
      readonly kind: "place";
      readonly field: string;
      readonly direction: SortDirection;
    }
  | {
      readonly kind: "move";
      readonly field: string;
      readonly offset: -1 | 1;
    }
  | { readonly kind: "remove"; readonly field: string };

/** Where a field stands in the ordering in force. */
type SortPlace = {
  readonly direction: SortDirection;
  /** From one. */
  readonly position: number;
  readonly count: number;
};

/**
 * The ordering, as headings and the sort panel show it. After "move" or
 * "remove" it asks for focus on the first control left of the panel, by these
 * ids: `<field>:up`, `<field>:down`, `<field>:remove`, and "panel". A heading
 * menu has none of them, so nothing moves there.
 *
 * Used by: React, Lit, Svelte.
 * React today: `useHeaderSort`, and half of `DataViewsSortPanel`. [DVB7]
 */
export type SortControls = Machine<
  {
    /** The reader's own terms, or none. */
    readonly stated: readonly SortTerm[];
    /** The ordering in force: the reader's, else the source's. */
    readonly places: ReadonlyMap<string, SortPlace>;
    /** What orders the rows, in words. */
    readonly summary: string;
    /** Why the last change of a field did nothing, while that ordering holds. */
    readonly refusal: {
      readonly field: string;
      readonly text: string;
    } | null;
  } & FocusState
> &
  FocusCommands & {
    /** Change the ordering and say what became of it. */
    readonly change: (change: SortChange) => void;
    /** Where that change leads, on page one; null without an address. */
    readonly spellHref: (change: SortChange) => string | null;
    readonly dismissRefusal: () => void;
  };

/** Create the sort of one table or one panel. */
export declare function createSortControls<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(context: BindingContext<TFields, TRow>): SortControls;

/** One change to one column. */
type ColumnChange = "hide" | "show" | "move-left" | "move-right";

/**
 * A column as the core reads it: everything but what it draws. Each binding
 * adds its own heading and cell.
 *
 * Used by: React, Lit, Svelte, as the base of their column type.
 * React today: the members of `DataTableColumn` without `header` and `cell`.
 * [DVB6]
 */
export type ColumnBase = DeclaredColumn & {
  readonly field?: string | undefined;
  readonly sizing?: ColumnSizing | undefined;
  readonly sortable?: boolean | undefined;
  readonly resizable?: boolean | undefined;
  /** At most one: it names each row and is never hidden. */
  readonly rowHeader?: boolean | undefined;
};

/** The members of a union that declare a name. */
type Declaring<TUnion, TName> = TUnion extends unknown
  ? TName extends keyof TUnion
    ? TUnion
    : never
  : never;

/** A name no member declares is unknown; one another member has, undefined. */
type Missing<TUnion, TName> = [Declaring<TUnion, TName>] extends [never]
  ? unknown
  : undefined;

/** What a path through an optional or nullable member may also read. */
type Absent<TMember> = undefined extends TMember
  ? undefined
  : null extends TMember
    ? undefined
    : never;

/** The keys a record declares, less its index signatures. */
type OwnKeys<TRow> = keyof {
  [K in keyof TRow as string extends K
    ? never
    : number extends K
      ? never
      : K]: TRow[K];
};

/** `undefined` where only an index signature matches the name. */
type Unchecked<TRow, TName> = TName extends OwnKeys<TRow> ? never : undefined;

/** What a path reads past one segment: `undefined` past a primitive. */
type Through<TValue, TRest extends string> = TValue extends object
  ? ValueAt<TValue, TRest>
  : undefined;

/** The value at a name of a record; a name holding a dot is a path. */
type ValueAt<TRow, TName extends string, TUnion = TRow> = TRow extends unknown
  ? TName extends `${infer THead}.${infer TRest}`
    ? THead extends keyof TRow
      ?
          | Through<NonNullable<TRow[THead]>, TRest>
          | Absent<TRow[THead]>
          | Unchecked<TRow, THead>
      : Missing<TUnion, THead>
    : TName extends keyof TRow
      ? TRow[TName] | Unchecked<TRow, TName>
      : Missing<TUnion, TName>
  : never;

/** `undefined` where the field belongs to some record types only. */
type Scoped<
  TFields extends readonly SchemaFieldDefinition[],
  TName extends string,
> = "appliesTo" extends keyof Extract<
  TFields[number],
  { readonly field: TName }
>
  ? undefined
  : never;

/**
 * The type of a field's value in a collection's record: what a cell is
 * handed. It says what the core's reader reads: `undefined` joins where a
 * record may lack the value, as a label a map does not hold.
 *
 * Used by: Lit and Svelte, to type a cell; React's `createColumns`.
 * React today: `ValueAt` and `Scoped`, private to `createColumns`; the types
 * above are theirs, word for word. [DVB6]
 */
export type FieldValueOf<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TName extends FieldNameOf<TFields>,
> = ValueAt<TRow, TName> | Scoped<TFields, TName>;

/** What names a column: its field, or an id of its own; never neither. */
type ColumnIdentity<TFields extends readonly SchemaFieldDefinition[]> =
  | {
      readonly field: FieldNameOf<TFields>;
      readonly id?: string | undefined;
    }
  | { readonly id: string; readonly field?: undefined };

/**
 * Check and freeze a list of columns: ids unique, an extra column's id no
 * field of the collection, one row header at most. `id` defaults to `field`.
 * The list remembers its collection, which `assertColumnsOver` compares: hand
 * a renderer the list itself, not a copy.
 *
 * Used by: each binding's `createColumns`.
 * React today: the body of `createColumns`. [DVB7]
 */
export declare function declareColumns<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  const TColumn extends Omit<ColumnBase, "id" | "field"> &
    ColumnIdentity<TFields>,
>(
  collection: Collection<TFields, TRow>,
  columns: readonly TColumn[],
): readonly (TColumn & { readonly id: string })[];

/**
 * Throw where `columns` came from `declareColumns` over another collection
 * than the renderer's own, naming that collection's fields. `part` is the
 * renderer's name, for the message. A list written by hand, or a copy, is
 * not checked: it carries no collection. Every renderer that takes declared
 * columns calls it, before `createColumnControls`, which does not repeat it.
 *
 * Used by: React, Lit, Svelte, and a renderer of an application's own.
 * React today: `assertColumnsOver`, in `src/lib/utils`, as it is. [DVB7]
 *
 * @throws When the columns were declared over another collection.
 */
export declare function assertColumnsOver<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  columns: readonly object[],
  collection: Collection<TFields, TRow>,
  part: string,
): void;

/** One declared column as the arrangement in force places it. */
type ArrangedSetting<TColumn extends ColumnBase> = {
  readonly column: TColumn;
  readonly hidden: boolean;
  readonly changes: Readonly<Record<ColumnChange, boolean>>;
};

/**
 * What `createColumnControls` takes beside the context.
 *
 * Used by: React, Lit, Svelte.
 * React today: the arguments of `useTableArrangement` and
 * `useColumnManagement`. [DVB7]
 */
export type ColumnControlsConfig<TColumn extends ColumnBase, TWords> = {
  /** The table's id. Without one, its columns are kept for the mount only. */
  readonly table?: string | undefined;
  readonly columns: readonly TColumn[];
  /**
   * Put a column's heading into a sentence. React's heading may be a node;
   * elsewhere it is `(column, write) => write(label)`.
   */
  readonly sayHeading: (
    column: TColumn,
    write: (heading: string) => string,
  ) => TWords;
};

/**
 * The table's columns: which show, in what order, how wide, and the changes
 * each takes. Hiding one asks for focus on the first left of the headings
 * that stood around it, by `heading:<id>`, then on "settings". The geometry
 * is replaced when new columns declare other widths, so read it from the
 * state.
 *
 * Used by: React, Lit, Svelte.
 * React today: `useColumnManagement`, `useColumnArrangement`,
 * `useTableArrangement` and `listColumnSettings`. [DVB7]
 */
export type ColumnControls<
  TColumn extends ColumnBase = ColumnBase,
  TWords = string,
> = Machine<
  {
    /** The columns shown, in order. */
    readonly shown: readonly TColumn[];
    /** Every declared column, hidden ones too. */
    readonly settings: readonly ArrangedSetting<TColumn>[];
    /** Whether a reset would change anything. */
    readonly resettable: boolean;
    /** Why nothing can change yet, in words, or null. */
    readonly waiting: string | null;
    /** The widths, their live preview, and the commands that move an edge. */
    readonly geometry: {
      readonly layout: ReadonlyChannel<ColumnLayoutState>;
      readonly interaction: GridInteraction;
    };
  } & FocusState,
  ColumnControlsConfig<TColumn, TWords>,
  TWords
> &
  FocusCommands & {
    readonly change: (columnId: string, change: ColumnChange) => void;
    readonly reset: () => void;
    /** Where a change, or "reset", leads before scripts run. */
    readonly spellHref: (
      change:
        | { readonly column: string; readonly change: ColumnChange }
        | "reset",
    ) => string | null;
  };

/** Create the column controls of one table. */
export declare function createColumnControls<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TWords,
  TColumn extends ColumnBase,
>(
  context: BindingContext<TFields, TRow, TWords>,
  config: ColumnControlsConfig<TColumn, TWords>,
): ColumnControls<TColumn, TWords>;

/**
 * Dragging, placing or nudging one column's edge, from plain numbers. It
 * holds the rules: a step of 16 pixels, a press that moved under 8 is a
 * click, the sign in right-to-left text, and the widths allowed. It follows
 * nothing by itself, so it is no `Machine` and has nothing to observe; the
 * width while it moves is the interaction's.
 *
 * Used by: React, Lit, Svelte.
 * React today: `ResizeHandle.tsx`, 427 lines. [DVB7]
 */
export type ColumnResize = {
  /** "placing": a click on the handle; the next press decides the width. */
  readonly state: ReadonlyChannel<"idle" | "dragging" | "placing">;
  /** A press on the handle. While placing, it ends that. */
  readonly pointerDown: (x: number) => void;
  /** Call it once a frame at most. */
  readonly pointerMove: (x: number) => void;
  readonly pointerUp: (x: number) => void;
  /**
   * The next press while placing: how far from the column's leading edge it
   * landed in the header row, or null anywhere else, which ends placing.
   */
  readonly place: (width: number | null) => void;
  /** True when the key moved the edge, or stopped moving it. */
  readonly press: (key: KeyPress) => boolean;
  /** The pointer was lost, focus left the heading, or the handle goes. */
  readonly cancel: () => void;
};

/** Create the resize of one column's edge. */
export declare function createColumnResize(config: {
  readonly column: string;
  readonly interaction: GridInteraction;
  /** What holds now; read as each gesture begins. */
  readonly read: () => {
    readonly width: number;
    readonly bounds: SizingBounds;
    readonly direction: TextDirection;
  };
  /** Say how placing works, once it starts. */
  readonly onPlacing?: (() => void) | undefined;
}): ColumnResize;

/**
 * The width of each shown column, and the grid's track list, from the space
 * the table has. The binding measures; this divides.
 *
 * Used by: React, Lit, Svelte.
 * React today: `useTableGeometry` without its observers. [DVB7]
 */
export declare function resolveTableGeometry(config: {
  readonly columns: readonly string[];
  readonly layout: ColumnLayoutState;
  readonly interaction: GridInteractionState;
  /** The space inside the table's border; null before it is measured. */
  readonly available: number | null;
  /** What the selection and settings cells take of it. */
  readonly reserved: number;
}): {
  readonly widths: readonly number[];
  /** Null with no columns. */
  readonly template: string | null;
};

/**
 * Whether a page of records is selected, and the edit "select all" makes.
 *
 * Used by: React, Lit, Svelte.
 * React today: `useSelectAllOnPage`. [DVB7]
 */
export type PageSelection = {
  readonly checked: boolean;
  /** Some are selected, not all. */
  readonly mixed: boolean;
  readonly toggle: () => void;
};

/** Read the selection over the records shown. */
export declare function readPageSelection(
  selection: SelectionGroup,
  ids: readonly string[],
): PageSelection;

/**
 * A row's name: the application's, else its header cell's text, else its
 * identity.
 *
 * Used by: React, Lit, Svelte.
 * React today: `useRowName`. [DVB7]
 */
export declare function readRowName(config: {
  readonly id: string;
  /** What the application calls the row, or null. */
  readonly label: string | null;
  /** The header cell's text, or null where it does not apply. */
  readonly header: string | null;
  /** The header draws its own cell, whose content is not that text. */
  readonly drawsHeader: boolean;
}): { readonly name: string; readonly fromHeader: boolean };

/**
 * A field's value as text, or null for one text cannot show.
 *
 * Used by: React, Lit, Svelte, in the cell without content of its own.
 * React today: `utils/spellFieldValue`. [DVB7]
 */
export declare function spellFieldValue(
  field: string,
  value: unknown,
  names: Pick<ResolvedLabels, "readOptionLabel">,
): string | null;

/**
 * What a table's status row says.
 *
 * Used by: React, Lit, Svelte.
 * React today: `utils/describeStatus`. [DVB7]
 */
export declare function describeStatus(
  status: DisplayStatus,
  messages: DataViewsMessages,
  names: Pick<ResolvedLabels, "noun">,
): string;

/**
 * What the saved views part says of its last command.
 *
 * Used by: React, Lit, Svelte.
 * React today: `describeViewStatus`. [DVB7]
 */
export declare function describeViewStatus(
  state: ViewCommandState | null,
  modified: boolean,
  messages: DataViewsMessages,
): string;

// ───────────────────────────────────────────────────────────────────────────
// 6. Pages, links and forms
// ───────────────────────────────────────────────────────────────────────────

/** One parameter a GET form carries as a hidden control. */
type HiddenField = {
  readonly key: string;
  readonly name: string;
  readonly value: string;
};

/** One of first, previous, next and last. */
type PageMove = {
  readonly label: string;
  readonly reachable: boolean;
  readonly window: Pick<ResultWindow, "page" | "cursor">;
  /** Stays a link after scripts run: a page is a place. */
  readonly href: string | null;
};

/**
 * Everything a pagination bar shows.
 *
 * Used by: React, Lit, Svelte.
 * React today: the body of `ScopedPaginationBar`. [DVB7]
 */
export type PaginationView = {
  readonly summary: string;
  readonly page: number;
  /** Null where pages cannot be counted. */
  readonly pageCountLabel: string | null;
  readonly pageOptions: readonly number[];
  readonly size: number;
  readonly sizeOptions: readonly number[];
  readonly moves: Readonly<
    Record<"first" | "previous" | "next" | "last", PageMove>
  >;
  /** What each GET form carries; null without an address, so no form. */
  readonly forms: {
    readonly page: readonly HiddenField[];
    readonly size: readonly HiddenField[];
  } | null;
};

/** Read the pagination of a provider. Read it again when its state moves. */
export declare function readPagination<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: Pick<
    BindingContext<TFields, TRow>,
    "provider" | "messages" | "names"
  >,
  sizes?: readonly number[],
): PaginationView;

/**
 * The hidden controls of a GET form: every parameter of an address, less the
 * ones its own controls submit.
 *
 * Used by: React, Lit, Svelte.
 * React today: `utils/listHiddenFields`. [DVB7]
 */
export declare function listHiddenFields(
  href: string | null,
  omit: readonly string[],
): readonly HiddenField[];

/**
 * Where a query command leads, as an href; null without an address or where
 * the source refuses it.
 *
 * Used by: React, Lit, Svelte, for links before scripts run.
 * React today: `common/utils/spellCommandHref`. [DVB7]
 */
export declare function spellCommandHref(
  query: QueryGroup,
  command: QueryCommand,
): string | null;

/**
 * Whether a click on a link may be handled in the page: the primary button,
 * and no key that asks for a new tab. It reads five members, not the DOM.
 *
 * Used by: React, Lit, Svelte.
 * React today: `utils/isPlainClick`. [DVB7]
 */
export declare function isPlainClick(event: {
  readonly button: number;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
}): boolean;

/**
 * Ticks when an href may have changed though the query did not: a saved view
 * opened, or another parameter of the address moved.
 *
 * Used by: React, Lit, Svelte.
 * React today: `useRedrawOnDestinationInputs`. [DVB7]
 */
export declare function watchDestinations<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(provider: DataViewsProvider<TFields, TRow>): ReadonlyChannel<number>;

// ───────────────────────────────────────────────────────────────────────────
// 7. ./testing: one set of scenarios for three bindings
// ───────────────────────────────────────────────────────────────────────────

/** A control as assistive technology finds it. */
type ScenarioControl = {
  readonly role: string;
  /** Null matches any name. */
  readonly name: string | null;
};

/**
 * How a scenario reaches a page. Each binding writes one, in about 60 lines;
 * the core's own runs over a machine's state, without a page. A scenario names
 * a control by role and name only, never an element or a selector, so Lit's
 * driver may search every shadow root and find the focus inside one.
 *
 * Used by: the test files of React, Lit and Svelte.
 * React today: nothing; each test reaches the page itself. [DVB6]
 */
export type ScenarioDriver = {
  /** The controls present with a role, and their states. */
  readonly list: (
    role: string,
  ) => readonly (ScenarioControl & Readonly<Record<string, unknown>>)[];
  readonly readFocus: () => ScenarioControl | null;
  readonly readText: () => string;
  /** Everything announced, in order. */
  readonly readAnnouncements: () => readonly string[];
  readonly type: (on: ScenarioControl, text: string) => void;
  readonly press: (on: ScenarioControl) => void;
  readonly pressKey: (
    on: ScenarioControl | null,
    key: Pick<KeyPress, "key"> & Partial<KeyPress>,
  ) => void;
  readonly focus: (on: ScenarioControl) => void;
  readonly leave: () => void;
  readonly resize: (width: number) => void;
  /** Scripts start, over a page mounted with `scripts: false`. */
  readonly hydrate: () => void;
  readonly settle: () => Promise<void>;
  readonly dispose: () => void;
};

/**
 * One scenario: a row of the reference cases that can be run.
 *
 * Used by: the test files of React, Lit and Svelte, and the core's own.
 * React today: nothing. [DVB6]
 */
export type Scenario = {
  /** The row's id, such as "BAR.EDIT.4". */
  readonly id: string;
  readonly title: string;
  readonly part: string;
  /** Run it over a page the binding mounts; reject with what did not hold. */
  readonly run: (
    mount: (setup: {
      readonly provider: DataViewsProvider<readonly SchemaFieldDefinition[]>;
      readonly parts: readonly Readonly<Record<string, unknown>>[];
      readonly messages: Partial<DataViewsMessages>;
      /** False mounts what the server sends, before any script runs. */
      readonly scripts: boolean;
    }) => ScenarioDriver | Promise<ScenarioDriver>,
  ) => Promise<void>;
};

/** The scenarios of some parts, or all of them. */
export declare function listScenarios(
  parts?: readonly string[],
): readonly Scenario[];

/**
 * The example API every binding's stories call, as one function over the
 * platform's own `Request`: a story hands it to its mock server in one line.
 *
 * Used by: the stories of React, Lit and Svelte.
 * React today: `storybook/machines/api`, bound to its mock server. [DVB6]
 */
export declare function answerExampleRequest(
  request: Request,
): Promise<Response>;
