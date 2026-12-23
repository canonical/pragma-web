/**
 * The query read as clauses: each clause and its place, the edit one takes,
 * what is suggested for it, and a field's clauses as a quick filter's words.
 */

import type {
  Predicate,
  PredicateCondition,
  PredicateEdit,
  PredicateOperand,
  PredicateOperator,
  PredicateRef,
} from "../query/index.js";
import type { QueryBarClause, QueryBarPreset } from "../queryBar/index.js";
import type { Facet, QueryIssue } from "../result/index.js";

/**
 * One conjunct of a slice, with its place among those at its address.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type PlacedConjunct = {
  readonly predicate: Predicate;
  readonly ref: PredicateRef;
};

/**
 * One conjunct of the filter, read as its own chip.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryPredicateClause = {
  readonly kind: "predicate";
  /** `field__operator__nth`: stable while the query keeps its conjuncts. */
  readonly id: string;
  /** The conjunct's place in the query. */
  readonly refs: readonly [PredicateRef];
  readonly predicate: Predicate;
  /** What the operator asserts, as `readCondition` reads it. */
  readonly condition: PredicateCondition;
};

/**
 * A field's one lower and one upper bound, read as one range chip where the
 * lower stands at or below the upper. A grouping of two conjuncts only:
 * the query holds them as two.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryRangeClause = {
  readonly kind: "range";
  /** `field__range`: a field holds at most one range. */
  readonly id: string;
  readonly field: string;
  /** The lower bound's place, then the upper's. */
  readonly refs: readonly [PredicateRef, PredicateRef];
  /** The `gte` conjunct. */
  readonly lower: Predicate;
  /** The `lte` conjunct. */
  readonly upper: Predicate;
  readonly condition: "range";
};

/**
 * The search text, read as a one-part chip.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QuerySearchClause = {
  readonly kind: "search";
  readonly id: "search";
  /** The search names no conjunct. */
  readonly refs: readonly [];
  readonly search: string;
};

/**
 * A parameter the link carried that was refused, read as an error chip.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryRefusedClause = {
  readonly kind: "refused";
  /** `refused__parameter`, then `__k` for the parameter's k-th repeat. */
  readonly id: string;
  /** A refused parameter names no conjunct of the query. */
  readonly refs: readonly [];
  readonly issue: QueryIssue;
};

/**
 * One chip the query reads as. Derived from the query state on every read
 * and never stored.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryClause =
  | QueryPredicateClause
  | QueryRangeClause
  | QuerySearchClause
  | QueryRefusedClause;

/**
 * Why two or more conjuncts on one field cannot all hold:
 * - `disjoint-options`: a single-valued choice asked to be in sets that
 *   share no option;
 * - `different-text`: a text asked to equal two different texts;
 * - `crossed-bounds`: a lower bound above an upper bound;
 * - `set-and-unset`: a field asked both to hold a value and to hold none.
 */
export type QueryContradictionKind =
  "disjoint-options" | "different-text" | "crossed-bounds" | "set-and-unset";

/**
 * Conjuncts on one field that cannot all hold, so the query matches
 * nothing. The query still applies; the bar explains the empty result and
 * offers the merge where there is one.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryContradiction = {
  readonly field: string;
  readonly kind: QueryContradictionKind;
  /** The conjuncts that cannot all hold, in canonical order. */
  readonly refs: readonly PredicateRef[];
  /**
   * The edit that resolves them into what was likely meant: one set of
   * every option asked for, or the two bounds swapped. Null where no one
   * reading stands out.
   */
  readonly merge: PredicateEdit | null;
};

/**
 * A symbol a reader types for an operator. A widened one asks for less
 * than it says: `>` reads as at least, since bounds are never strict, and
 * the bar says so.
 */
export type TypedSymbol = {
  readonly symbol: string;
  readonly widened: boolean;
};

/**
 * The operator a typed symbol reads as on a field, and whether widened.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type TypedSymbolReading = {
  readonly operator: PredicateOperator;
  readonly widened: boolean;
};

/** A part of a clause the chip's Entry can take. */
export type QueryBarPart = QueryBarClause["parts"][number]["part"];

/**
 * A clause being built or edited: the session's own, never a copy of what
 * applies. It stands in its chip while the chip holds an Entry.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarDraft =
  | {
      readonly kind: "predicate";
      /** The applied clause being edited, or null while one is built. */
      readonly origin: {
        readonly id: string;
        readonly ref: PredicateRef;
        /** The conjunct as it applied when the edit opened. */
        readonly held: Predicate;
      } | null;
      readonly field: string;
      /** Null until one is chosen. */
      readonly operator: PredicateOperator | null;
      /** The values chosen so far. */
      readonly operands: readonly PredicateOperand[];
    }
  | {
      readonly kind: "search";
      readonly origin: { readonly id: string; readonly ref: null };
      /** The search as it applies. */
      readonly text: string;
    };

/**
 * What choosing one of the bar's suggestions writes into its draft.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarChoice =
  | { readonly kind: "field"; readonly field: string }
  | {
      readonly kind: "operator";
      readonly operator: PredicateOperator;
      /** The operands the operator brings, as presence's do; null keeps the draft's. */
      readonly operands: readonly PredicateOperand[] | null;
    }
  | { readonly kind: "value"; readonly operand: PredicateOperand }
  | { readonly kind: "preset"; readonly preset: QueryBarPreset };

/**
 * One of the bar's suggestions, with what choosing it writes.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarOption = {
  readonly id: string;
  readonly label: string;
  /** A secondary word, such as an operator's symbol or a value's count. */
  readonly hint?: string | undefined;
  /** The clause holds it already. */
  readonly current?: boolean | undefined;
  /** It cannot be chosen. */
  readonly disabled?: boolean | undefined;
  readonly choice: QueryBarChoice;
};

/** The facets the suggested values are listed and counted from, by field. */
export type SuggestedFacets = {
  /**
   * The facets of the result answering the applied filter and search, or
   * null while no result answers it: what counts and ranges are read from.
   */
  readonly answered: Readonly<Record<string, Facet>> | null;
  /**
   * The facets the latest result answered, whichever query it answered, or
   * null before any: what the server's options are listed from, so they stay
   * until a newer result lands.
   */
  readonly latest: Readonly<Record<string, Facet>> | null;
};

/**
 * The query bar's edit session, the one state the bar keeps of its own.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarSession = {
  /** What is typed in the free-text entry. */
  readonly text: string;
  /** The clause in its chip's Entry, or null while none holds one. */
  readonly draft: QueryBarDraft | null;
  /** The part the Entry takes; null while no chip holds one. */
  readonly part: QueryBarPart | null;
  /** What is typed in the chip's Entry. */
  readonly typed: string;
  /** Why the typed value cannot be read, once a commit tried it. */
  readonly invalid: string | null;
  /** The roving item that holds the toolbar's stop. */
  readonly activeItem: string;
  /** The part that takes focus once the stop rests on its chip. */
  readonly focus: {
    readonly item: string;
    readonly part: QueryBarPart;
    /** The operator of the clause the part belongs to, where it tells parts apart. */
    readonly operator: PredicateOperator | null;
  } | null;
};

/**
 * Everything that moves the edit session.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type QueryBarSessionAction =
  | { readonly type: "typeText"; readonly text: string }
  | { readonly type: "typePart"; readonly text: string }
  | {
      readonly type: "edit";
      readonly draft: QueryBarDraft;
      readonly part: QueryBarPart;
      readonly typed: string;
    }
  | { readonly type: "invalid"; readonly reason: string }
  | {
      readonly type: "close";
      readonly item: string;
      readonly focus: QueryBarPart | null;
      /** The operator of the clause closed, which tells a range's bounds apart. */
      readonly operator?: PredicateOperator | null;
    }
  | { readonly type: "moveStop"; readonly item: string }
  | { readonly type: "focused" };

/**
 * One word of a quick filter: what it shows, whether the query holds its
 * condition, and the edit choosing it makes. Derived from the query state
 * on every read and never stored.
 */
export type QuickFilterWord = {
  /** The value the word stands for; null for "All". */
  readonly value: PredicateOperand | null;
  readonly label: string;
  readonly current: boolean;
  /** Whether a none-of set of the field holds the value. */
  readonly excluded: boolean;
  /** The edit choosing the word makes; null where it would change nothing. */
  readonly edit: PredicateEdit | null;
};

/** A quick filter's applied values: how many, and the condition they share. */
export type QuickFilterApplied = {
  readonly count: number;
  /** The condition every applied conjunct asserts; absent where they differ. */
  readonly condition?: PredicateCondition | undefined;
};
