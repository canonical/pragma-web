/**
 * The presentation contract: the arrangement in force — column widths,
 * order and visibility as keyed JSON — layered from the columns' declared
 * defaults, then the viewer's default arrangement with no view open, or
 * the open view's saved arrangement and the viewer's own changes to it;
 * the persistor that keeps the viewer's layers; the record the provider
 * owns over them, with the layers and the write-behind it is built from;
 * and the columns a renderer declares and the arrangement places.
 */

import type { ReadonlyChannel } from "../observable/index.js";

/**
 * A JSON value.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

/**
 * Presentation as keyed JSON values — widths, order, visibility and the
 * like — as a view saves it and as viewer preferences hold it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ViewPresentation = { readonly [key: string]: JsonValue };

/**
 * Where presentation preferences apply: the collection's default
 * arrangement, or one view's own, which is distinct from the presentation
 * saved with the view.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type PresentationTarget = "default" | { readonly view: string };

/**
 * Preference keys to set, each to a JSON value, or to remove when
 * undefined. JSON drops undefined, so a REST-backed store sends removals
 * explicitly.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type PreferencePatch = {
  readonly [key: PreferenceKey]: JsonValue | undefined;
};

/**
 * The outcome of a preference write: `missing` when its view is not there,
 * which is final — a change to a view that is gone is dropped, not kept.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type PreferenceResult =
  { readonly status: "saved" } | { readonly status: "missing" };

/**
 * One exact preference key: `table.<id>.order`, `table.<id>.hidden` or
 * `table.<id>.width.<column>`, `<id>` being the table id as `spellTableId`
 * spells it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type PreferenceKey = `table.${string}.${string}`;

/**
 * What a clear removes: every table's keys (`table`), one table's
 * (`table.<id>`), or one exact key, which never matches a longer key it
 * prefixes.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type PreferenceScope = "table" | `table.${string}` | PreferenceKey;

/**
 * One viewer's preferences per target: writes are atomic, failures reject,
 * and `subscribe` hears every change.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type Persistor = {
  /** The preferences at a target; empty for a view that does not exist. */
  readonly readPresentation: (
    target: PresentationTarget,
  ) => Promise<ViewPresentation>;
  /**
   * Apply a patch atomically. The last committed write wins for one key
   * only: patches of different keys never overwrite each other. Resolves
   * `missing` for a view the persistor does not have; the presentation
   * then drops that view's changes and retries nothing.
   */
  readonly patchPresentation: (
    target: PresentationTarget,
    patch: PreferencePatch,
  ) => Promise<PreferenceResult>;
  /**
   * Remove in one transaction every key at the target, or those in the
   * scopes; `missing` for a view the persistor does not have.
   */
  readonly clearPresentation: (
    target: PresentationTarget,
    scopes?: readonly PreferenceScope[],
  ) => Promise<PreferenceResult>;
  /**
   * Hear that the persistor changed, here or in another tab; read again to see
   * how. The storage stays the authority. A write's own notice comes before
   * the write resolves, and a read begun after a write was called sees it.
   */
  readonly subscribe: (listener: () => void) => () => void;
};

/**
 * The presentation in force, as a renderer reads it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type PreferencesState = {
  /**
   * The arrangement in force: the open view's saved presentation under the
   * viewer's own changes to that view, or the viewer's default arrangement
   * with no view open, merged key by key. A renderer's declared defaults
   * fill every key left out.
   */
  readonly presentation: ViewPresentation;
  /**
   * The viewer's own changes where a change is written now: the open view's
   * own preferences, or the default arrangement with no view open. What a
   * reset can clear, since everything beneath it is the view's or declared.
   */
  readonly own: ViewPresentation;
  /** Why preferences are not being read or saved; null without a persistor. */
  readonly presentationReason: string | null;
};

/**
 * A collection's presentation: the one authority for what is presentation
 * — column widths, order and visibility — over the store its provider was
 * given, or in memory for the session without one. Changes apply at once
 * and are written behind, batched per target; a change not yet sent when a
 * read began, or whose write failed, wins over that read.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type Presentation = {
  readonly state: ReadonlyChannel<PreferencesState>;
  /**
   * Read the store and hear its changes until the release is called; the
   * last release writes every change still gathering. Nothing reads the
   * store before, so a server render stays at the declared arrangement, or at
   * the preferences the initial state carries.
   */
  readonly observe: () => () => void;
  /**
   * Read the preferences again, and write again the changes whose write
   * failed.
   */
  readonly refresh: () => void;
  /**
   * Change the arrangement: the open view's own preferences, or the default
   * arrangement when none is open. Applied at once and saved behind; a save
   * that fails is reported on `presentationReason`, never undone. A key set
   * to undefined is removed, so the layer beneath shows through. True when
   * the arrangement in force, or the viewer's own, changed.
   */
  readonly arrange: (patch: PreferencePatch) => boolean;
};

/**
 * A saved view as the presentation layers it: its identity and the
 * arrangement it was saved with. The saved-view session hands this over
 * whenever the open view changes; the presentation never reads the views.
 */
export type ShownView = {
  readonly id: string;
  readonly presentation: ViewPresentation;
};

/** The provider's presentation, with what only the provider and its views call. */
export type OwnedPresentation = Presentation & {
  /**
   * Layer the open view, or none. Its saved presentation goes under the
   * viewer's own preferences for it, which are read from the store when
   * the view's identity changes while observed; the same view revised
   * keeps them, and a view shown again keeps the changes made to it before.
   */
  readonly show: (view: ShownView | null) => void;
  /**
   * Write a followed link's arrangement as your change to the view it
   * names, in place of the link not yet adopted.
   */
  readonly adoptLink: (arrangement: ViewArrangement) => void;
  /**
   * The keys you hold in a scope, every key without one, at a view's
   * target, the defaults' for null, or where a change is written now when
   * left out. A followed link's keys count while not yet adopted.
   */
  readonly listOwnKeys: (
    scopes: readonly PreferenceScope[] | undefined,
    view?: string | null,
  ) => readonly string[];
  /**
   * Remove the keys you hold in a scope at the same target, in one clear
   * the store is sent, a followed link's among them; false when there
   * were none.
   */
  readonly clear: (
    scopes: readonly PreferenceScope[] | undefined,
    view?: string | null,
  ) => boolean;
};

/** Configuration of one provider's presentation. */
export type PresentationConfig = {
  /** Where the viewer's layers live; in memory for the session when left out. */
  readonly store?: Persistor | undefined;
  /**
   * The arrangement a followed link carries, with the view the link named;
   * none when left out. It is the viewer's explicit choice, so it is drawn
   * over every layer from the first render, and once the presentation is
   * first observed it becomes the viewer's own change to that view, or to
   * the default arrangement with no view named, written like any other
   * change: no read of the store after it can undo it.
   */
  readonly linked?: ViewArrangement | undefined;
  /**
   * The view the provider opens on, shown before it is listed, so the
   * default arrangement is never drawn beneath it; none when left out.
   */
  readonly opening?: string | null | undefined;
  /**
   * The viewer's own preferences as they are known before the store is read:
   * those of the view opened on, or the defaults with none. The store's first
   * read replaces them; with no store given, the session's starts with them.
   */
  readonly preferences?: ViewPresentation | undefined;
};

/**
 * An arrangement with the saved view it belongs to, or null for the default
 * arrangement: what a followed link carries.
 */
export type ViewArrangement = {
  readonly view: string | null;
  readonly presentation: ViewPresentation;
};

/**
 * One target's preferences, with the change that last wrote each key here
 * and the keys whose last write failed.
 */
export type PreferenceLayer = {
  /** The values, as the viewer last changed them or the store last read. */
  readonly values: Readonly<Record<string, JsonValue>>;
  /** Whether a read has settled here; before one, the store may hold more. */
  readonly settled: boolean;
  /** Change keys at once; the change is numbered for the next read to weigh. */
  readonly change: (patch: PreferencePatch, token: number) => void;
  /**
   * Remove the keys in the scopes as change `token`, kept from every read
   * until the clear lands; the keys it held.
   */
  readonly clear: (
    scopes: readonly PreferenceScope[] | undefined,
    token: number,
  ) => readonly string[];
  /**
   * Take a read begun after change `began` into the layer. A key not yet
   * sent when it began, still in flight, or whose write failed keeps its
   * value here, as does a clear not landed when it began.
   */
  readonly settle: (
    read: ViewPresentation,
    since: number,
    began: number,
  ) => void;
  /** Mark clear `token` landed in the store, or failed. */
  readonly markCleared: (token: number, isFailed: boolean) => void;
  /**
   * Send the failed clears again as change `token`, each reported until it
   * settles; their scopes.
   */
  readonly retryClears: (
    token: number,
  ) => readonly (readonly PreferenceScope[] | undefined)[];
  /** The change that last wrote a key, or undefined for a key never changed. */
  readonly readChangeToken: (key: string) => number | undefined;
  /** Mark keys as sent to the store and not yet answered. */
  readonly markSent: (keys: readonly string[]) => void;
  /** Mark keys as written: their earlier failure, if any, is over. */
  readonly markWritten: (keys: readonly string[]) => void;
  /** Mark keys as failed to write; they are kept and reported until retried. */
  readonly markFailed: (keys: readonly string[]) => void;
  /** The keys whose last write failed, with their values, as a patch. */
  readonly listUnsaved: () => PreferencePatch;
  /** Whether any key's last write, or any clear, failed and is not yet saved. */
  readonly hasFailed: () => boolean;
};

/** One target's layer with the target it is written to. */
export type KeptLayer = {
  readonly layer: PreferenceLayer;
  readonly target: PresentationTarget;
};

/** Configuration of one preference writer: the store and what to tell after a write settles. */
export type PreferenceWriterConfig = {
  readonly store: Persistor;
  /** Publish the presentation after a write settled, well or badly. */
  readonly publish: () => void;
  /**
   * A view the store no longer has was written to: its layer has nothing
   * left to keep, and nothing to retry.
   */
  readonly forget: (target: PresentationTarget) => void;
};

/**
 * The write-behind of one presentation: changes applied at once to their
 * layer, gathered by target and written behind.
 */
export type PreferenceWriter = {
  /** Change a target's preferences at once, and write the change behind. */
  readonly persist: (kept: KeptLayer, patch: PreferencePatch) => void;
  /** Write every change gathered so far, each target's merged into one. */
  readonly flush: () => void;
  /** Write again every key of a layer whose last write failed. */
  readonly resend: (kept: KeptLayer) => void;
  /**
   * Remove a layer's keys in a scope at once, every key without one, with
   * the changes in it still gathering, and send one clear of the scope.
   */
  readonly clear: (
    kept: KeptLayer,
    scopes: readonly PreferenceScope[] | undefined,
  ) => void;
  /** The last change a flush has sent: what a read begun now cannot know past. */
  readonly flushed: number;
  /** The last change made: a read begun now knows every clear up to it. */
  readonly changed: number;
  /** Why the latest failed write failed, or empty before any. */
  readonly failure: string;
};

/**
 * A column as a renderer declares it, for the arrangement to order and
 * show: its identity and whether the viewer may hide it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DeclaredColumn = {
  readonly id: string;
  /** Whether the viewer may hide the column. Defaults to true. */
  readonly hideable?: boolean | undefined;
};

/**
 * One column as the arrangement in force places it: the column as it was
 * declared, in its order, hidden or shown, with the width the arrangement
 * holds for it or null.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ArrangedColumn<TColumn extends DeclaredColumn = DeclaredColumn> = {
  readonly column: TColumn;
  readonly hidden: boolean;
  /** The width the arrangement holds, unbounded; null for none usable. */
  readonly width: number | null;
};

/**
 * What a column command reads: the table's id, the columns a renderer
 * declares, the arrangement in force, and the column the command changes.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ColumnCommandConfig<
  TColumn extends DeclaredColumn = DeclaredColumn,
> = {
  /** The id of the table whose keys the change reads and writes. */
  readonly table: string;
  /** The columns as the renderer declares them, in their declared order. */
  readonly columns: readonly TColumn[];
  /** The arrangement in force. */
  readonly presentation: ViewPresentation;
  /** The column to change. */
  readonly id: string;
};

/**
 * What moving a column reads: a column command's inputs, and which way the
 * column moves among the shown columns.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type MoveColumnConfig<TColumn extends DeclaredColumn = DeclaredColumn> =
  ColumnCommandConfig<TColumn> & {
    /**
     * Before the shown column preceding it, `-1`, or after the shown column
     * following it, `1`.
     */
    readonly offset: -1 | 1;
  };

/**
 * What spelling a column arrangement into link parameters reads: the
 * parameters to carry it over, the columns a renderer declares, and the
 * arrangement, or null for none.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type SpellColumnArrangementConfig<
  TColumn extends DeclaredColumn = DeclaredColumn,
> = {
  /** The id of the table whose arrangement the link carries. */
  readonly table: string;
  /** The parameters the link carries; left unchanged. */
  readonly params: URLSearchParams;
  /** The columns as the renderer declares them, in their declared order. */
  readonly columns: readonly TColumn[];
  /** The arrangement the link carries, or null to carry none. */
  readonly presentation: ViewPresentation | null;
};
