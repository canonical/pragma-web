/**
 * The rows a virtualized table mounts, and what they are worked out by: the
 * virtual range with the runs it publishes, over the sizes it indexes.
 */

import type { DisplayEntry, DisplayEntryKind } from "../display/index.js";
import type { ReadonlyChannel } from "../observable/index.js";
import type { RowModel } from "../rows/index.js";

/** What `createVirtualRows` starts from. */
export type VirtualRowsConfig = {
  /** The height a row is placed at until it is measured, in pixels. */
  readonly estimatedRowHeight: number;
  /** Whether the binding measures rows: without it, none is ever awaited. */
  readonly canMeasure: boolean;
};

/** One row to mount. */
export type MountedRow = {
  readonly entry: DisplayEntry;
  /**
   * The space of the rows left out right before it, in pixels, as its margin;
   * 0 for none. Before the first row it is the body's padding instead.
   */
  readonly gap: number;
};

/** The rows to mount, and the space of the others. */
export type RowLayout = {
  /** In display order. */
  readonly rows: readonly MountedRow[];
  /** The space before the first row, in pixels. */
  readonly before: number;
  /** The space after the last row, in pixels. */
  readonly after: number;
};

/**
 * What a virtualized body draws.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type MountedRows = RowLayout & {
  /**
   * Whether a mounted row still has to be measured, or a scroll to be put
   * right: the body is busy meanwhile.
   */
  readonly measuring: boolean;
};

/**
 * One table's virtual rows: which to mount for a viewport, and where the
 * viewport must scroll so that what a reader sees holds still.
 *
 * A binding draws `get()`, and tells in turn:
 *
 * 1. `setEntries` as it draws, so the rows always are the entries drawn.
 * 2. `attach` as a row is on the page, `place` once the viewport is known and
 *    each time it scrolls or is resized, and `measure` with the rows' sizes.
 * 3. `settle` after each drawing. Where it is no longer what `get()` says,
 *    draw again before the browser paints.
 *
 * Where `measure` or `settle` answers a number, scroll the viewport there and
 * `place` it again.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type VirtualRows = ReadonlyChannel<MountedRows> & {
  /** Every row, for a server and for the first drawing over its page. */
  readonly readAll: () => MountedRows;
  /** Replace the entries. Notifies nobody: whoever sets them is drawing. */
  readonly setEntries: (entries: readonly DisplayEntry[]) => void;
  /** A row is on the page, to be measured. Its answer says that it left. */
  readonly attach: (id: string) => () => void;
  /**
   * Keep the row that holds focus mounted, with a neighbour on each side,
   * wherever the viewport is; null lets it go.
   */
  readonly retain: (id: string | null) => void;
  /** Place the viewport among the rows: its scroll, and how much it shows. */
  readonly place: (start: number, size: number) => void;
  /**
   * Record the sizes of mounted rows, by entry id, and the one width all rows
   * share, or null in a report of no row. A new width outdates the size of
   * every row that is not mounted.
   */
  readonly measure: (
    sizes: readonly (readonly [id: string, size: number])[],
    rowWidth: number | null,
  ) => number | null;
  /**
   * Take in a drawing: what was drawn, the records it showed, and the column
   * tracks. New tracks outdate the size of every row that is not mounted, and
   * a replaced record its own.
   */
  readonly settle: (drawing: {
    readonly drawn: MountedRows;
    readonly model: RowModel<object>;
    readonly tracks: string | undefined;
  }) => number | null;
};

/**
 * Configuration of one table's virtual range.
 */
export type VirtualRangeConfig = {
  /**
   * Each entry kind's size before it is measured, in pixels. An estimate
   * places an entry and never clips one: every entry is measured once it
   * is mounted. Keyed by kind, so no kind of entry joins without one.
   */
  readonly estimates: Readonly<Record<DisplayEntryKind, number>>;
};

/**
 * One run of consecutive entries to mount.
 */
export type MountedRun = {
  /** The position of the run's first entry. */
  readonly start: number;
  /** The position after the run's last entry. */
  readonly end: number;
  /** The space of the entries skipped before the run, in pixels. */
  readonly before: number;
};

/**
 * Which entries to mount, and the space the others take.
 */
export type MountedRange = {
  /** Runs of consecutive entries, in display order. */
  readonly runs: readonly MountedRun[];
  /** The space of the entries after the last run, in pixels. */
  readonly after: number;
};

/**
 * One table's virtual range: which of its entries to mount for a viewport,
 * published as a channel that notifies only when that answer changes.
 *
 * Everything is keyed by entry id — measurements, the scroll anchor and
 * the retained entry — so an entry that moves or leaves takes nothing that
 * belongs to another with it. Positions are the current entries' only.
 *
 * The one record on this surface that *is* its channel rather than
 * publishing one under `state`. A range has exactly one thing to observe
 * and its commands only ever change that one thing, so a `state` member
 * would name the record twice; it reads as a channel with commands, which
 * is what a renderer holds it as.
 */
export type VirtualRange = ReadonlyChannel<MountedRange> & {
  /**
   * Replace the entries. Notifies nobody: whoever sets them is rendering
   * them. Measurements of entries that left are dropped, so retention is
   * bounded by the entries displayed. The anchor keeps its place when
   * entries are added or removed before it, and the viewport stays put
   * when the anchor itself left. Returns how far to scroll for that.
   */
  readonly setEntries: (entries: readonly DisplayEntry[]) => number;
  /**
   * Place the viewport, in the entries' own coordinates: where it starts,
   * and how much it shows. The entry at its start becomes the anchor,
   * except at the very top, where entries added before it are shown rather
   * than scrolled past.
   */
  readonly setViewport: (start: number, size: number) => void;
  /**
   * Record mounted entries' measured sizes, by entry id. Returns how far
   * to scroll so the anchor stays where it is on screen.
   */
  readonly measure: (
    sizes: Iterable<readonly [id: string, size: number]>,
  ) => number;
  /**
   * Forget the measurements of unmounted entries — those named, or `"all"`
   * when a change such as a new width outdates every one. Mounted entries
   * keep theirs: they are measured again when they change. Returns how far
   * to scroll to keep the anchor in place.
   */
  readonly invalidate: (ids: Iterable<string> | "all") => number;
  /**
   * Keep one entry mounted, with a neighbour on each side, wherever the
   * viewport is; null keeps none. An id not displayed is ignored.
   */
  readonly retain: (id: string | null) => void;
};

/** The sizes of one sequence of entries, summed in logarithmic time. */
export type SizeIndex = {
  /** The size of the entry at one position. */
  readonly readSize: (position: number) => number;
  /** Replace the size of the entry at one position. */
  readonly set: (position: number, size: number) => void;
  /**
   * The summed size of every entry before one position: where it starts.
   * At the sequence's length, the whole: read from the same tree, so it
   * never drifts from the offsets beside it. Throws outside `0..length`.
   */
  readonly readOffset: (position: number) => number;
  /**
   * The position of the entry covering one offset: the last whose start is
   * at or before it, held to the sequence. An empty sequence answers 0.
   */
  readonly findPosition: (offset: number) => number;
};
