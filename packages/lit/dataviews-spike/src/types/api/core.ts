/**
 * What the binding needs from the core and pragma-web#1800 does not have.
 * The contract for the core's own work: none of it is Lit's to write, and
 * nothing here is exported from the Lit package.
 */

import type {
  Collection,
  DataViewsMessages,
  DataViewsProvider,
  DisplayStatus,
  ReadonlyChannel,
  ResetConfig,
  RowRecord,
  SchemaFieldDefinition,
  SortTerm,
  Source,
  SourcePage,
  SourceRequest,
  DataViewsStore as StoreOf1800,
} from "@canonical/dataviews-core";
import type { ResolvedLabels } from "@canonical/dataviews-core/bindings";
// Not on the core's root, so read from the copy.
import type { SelectionState } from "./core-1800/lib/selection/index.js";
import type { AnswerGroup, VisitGroup } from "./core-1800/lib/store/index.js";

/**
 * The store after React's clean-up: `visit` is `selection`, its state and
 * commands on one level; `answer` is `result`; a reset spells its address.
 */
export type DataViewsStore<TRow extends object = RowRecord> = Pick<
  StoreOf1800<TRow>,
  | "query"
  | "preferences"
  | "reset"
  | "listChanges"
  | "listResetRefusals"
  | "readSnapshot"
> & {
  readonly selection: VisitGroup["selection"] & {
    readonly state: ReadonlyChannel<SelectionState>;
  };
  readonly result: AnswerGroup<TRow>;
  /** Where a reset leads without scripts; null without an adapter. */
  readonly spellResetHref: (config?: ResetConfig) => string | null;
};

/** A message topic with one latest answer: a later one replaces it. */
export type AnnouncerTopic = "ordering";

/** What an announcer's region shows: one entry per announcement, keyed. */
export type Announcement = { readonly key: number; readonly text: string };

/**
 * A root's announcer without its region: it gathers what is said in one
 * moment, drops repeats, replaces by topic, and clears what was spoken.
 * React's `Announcer`, less its markup.
 */
export type Announcer = {
  readonly announcements: ReadonlyChannel<readonly Announcement[]>;
  readonly announce: (message: string, topic?: AnnouncerTopic) => void;
  /** Drops what waits and what is shown, and every timer. */
  readonly stop: () => void;
};
export declare function createAnnouncer(options?: {
  /** Holds only the latest, for a status region inside a modal dialog. */
  readonly atomic?: boolean;
}): Announcer;

/** One header's sort, over the whole ordering. React's `useHeaderSort`. */
export type HeaderSort = {
  /** The field's place among the effective terms, or null. */
  readonly precedence: number | null;
  readonly direction: SortTerm["direction"] | null;
  /** Whether this header carries `aria-sort`: one column at most. */
  readonly primary: boolean;
  /** The ordering a press leaves. */
  readonly next: (additive: boolean) => readonly SortTerm[];
  /** Where a press leads without scripts, or null. */
  readonly href: string | null;
};
export declare function readHeaderSort<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(provider: DataViewsProvider<TFields, TRow>, field: string): HeaderSort;

/** Where each page control leads. React's `ScopedPaginationBar`. */
export type PageDestinations = {
  readonly first: string | null;
  readonly previous: string | null;
  readonly next: string | null;
  readonly last: string | null;
  /** The rest of the query, for the page and size forms' hidden inputs. */
  readonly carried: readonly (readonly [name: string, value: string])[];
};
export declare function readPageDestinations<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(provider: DataViewsProvider<TFields, TRow>): PageDestinations;

/** Which of the page's rows are selected. React's `useSelectAllOnPage`. */
export declare function readPageSelection(
  selected: ReadonlySet<string>,
  ids: readonly string[],
): "none" | "some" | "all";

/** A status in words. React's `describeStatus`. */
export declare function describeStatus(
  status: DisplayStatus,
  messages: DataViewsMessages,
  names: Pick<ResolvedLabels, "noun">,
): string;

/**
 * A channel over everything a spelled address reads: the query, the
 * preferences and the adapter's other parameters. React's
 * `subscribeToDestinationInputs`.
 */
export declare function watchDestinations<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(provider: DataViewsProvider<TFields, TRow>): ReadonlyChannel<number>;

/** A click a link takes over: primary button, no modifier. */
export declare function isPlainClick(
  event: Pick<
    MouseEvent,
    "button" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey"
  >,
): boolean;

/**
 * A roving tab stop as a state machine: which item holds the stop, and where
 * a key moves it. The binding finds the items and moves the focus.
 */
export declare function moveRovingStop(options: {
  readonly items: readonly string[];
  readonly active: string;
  readonly key: string;
  readonly direction: "ltr" | "rtl";
}): string;

/**
 * A source that answers its first request with the server's page, and asks
 * `source` for every other. The spike's `createHeldSource`.
 */
export declare function createLoadedSource<TRow extends object>(options: {
  readonly source: Source<TRow>;
  readonly loaded: LoadedPage<TRow>;
}): Source<TRow>;

/** What the server hands over: a request and its page, as plain data. */
export type LoadedPage<TRow extends object = RowRecord> = {
  readonly request: Omit<SourceRequest, "requestId">;
  readonly page: SourcePage<TRow>;
};
/** Reads it on the server; null while the provider has no answer. */
export declare function readLoadedPage<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(provider: DataViewsProvider<TFields, TRow>): LoadedPage<TRow> | null;

/**
 * Columns checked against a collection. React's `createColumns` and
 * `assertColumnsOver`, less the type of what a cell draws.
 */
export declare function assertColumnsOver(
  columns: readonly object[],
  collection: Collection<readonly SchemaFieldDefinition[], never>,
): void;
