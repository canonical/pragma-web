import type { DisplayEntry } from "../display/index.js";
import createVirtualRange from "./createVirtualRange.js";
import layOutRows from "./layOutRows.js";
import listReplaced from "./listReplaced.js";
import type { MountedRows, VirtualRows, VirtualRowsConfig } from "./types.js";

/**
 * Create one table's virtual rows: the range that says which are mounted, the
 * rows that still have to be measured, and the scroll that keeps what a reader
 * sees in place as rows above it are measured, replaced, added or removed.
 *
 * It reads no DOM: a binding reports plain numbers, and scrolls where it is
 * told to.
 *
 * @note Impure: holds the entries, their sizes, the viewport and the row kept
 * mounted, and notifies subscribers as what to draw changes.
 *
 * @param config - The height a row starts at, and whether rows are measured.
 * @returns The rows.
 * @throws When the height is not a positive number.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createVirtualRows({
  estimatedRowHeight,
  canMeasure,
}: VirtualRowsConfig): VirtualRows {
  const range = createVirtualRange({
    estimates: { record: estimatedRowHeight, status: estimatedRowHeight },
  });
  const listeners = new Set<() => void>();
  let entries: readonly DisplayEntry[] = [];
  /** What the rows were laid out from, so they are only once. */
  let laid = { mounted: range.get(), entries };
  let current: MountedRows = {
    ...layOutRows(range.get(), entries),
    measuring: false,
  };
  /** Every entry's row, once asked for; null as the entries change. */
  let all: MountedRows | null = null;
  /** The mounted rows not measured since they were attached. */
  const awaiting = new Set<string>();
  /**
   * Where the viewport starts as far as the range knows. A correction is made
   * from here, never from the viewport's scroll, which the browser may
   * already have held to the end of a page that shrank.
   */
  let start = 0;
  /** How far the entries set since the last drawing move the viewport. */
  let shift = 0;
  /**
   * Whether a correction for forgotten sizes is to be made again once their
   * gaps are drawn: until then the page may be too short to hold it.
   */
  let isOwed = false;
  let width: number | null = null;
  let previous: Omit<Parameters<VirtualRows["settle"]>[0], "drawn"> | null =
    null;

  const layOut = (): void => {
    const mounted = range.get();
    if (laid.mounted === mounted && laid.entries === entries) return;
    laid = { mounted, entries };
    current = { ...current, ...layOutRows(mounted, entries) };
  };
  const publish = (): void => {
    const before = current;
    layOut();
    const measuring = canMeasure && (awaiting.size > 0 || isOwed);
    if (measuring !== current.measuring) current = { ...current, measuring };
    if (current === before) return;
    for (const listener of [...listeners]) listener();
  };
  /** Move the viewport, some of it for sizes that were forgotten. */
  const correct = (moved: number, forgotten: number): void => {
    start += moved + forgotten;
    if (forgotten !== 0) isOwed = true;
  };

  return {
    get: () => current,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    readAll: () => {
      const runs = [{ start: 0, end: entries.length, before: 0 }];
      all ??= { ...layOutRows({ runs, after: 0 }, entries), measuring: false };
      return all;
    },
    setEntries: (next) => {
      if (next === entries) return;
      entries = next;
      shift += range.setEntries(next);
      all = null;
      layOut();
    },
    attach: (id) => {
      awaiting.add(id);
      return () => {
        awaiting.delete(id);
      };
    },
    retain: (id) => {
      range.retain(id);
      publish();
    },
    place: (nextStart, size) => {
      // Until a correction is made again, the scroll may be one the browser
      // held short of it: nothing to place from.
      if (isOwed) return;
      start = nextStart;
      range.setViewport(start, size);
      publish();
    },
    measure: (sizes, rowWidth) => {
      for (const [id] of sizes) awaiting.delete(id);
      const isRewrapped =
        rowWidth !== null && width !== null && rowWidth !== width;
      width = rowWidth ?? width;
      const forgotten = isRewrapped ? range.invalidate("all") : 0;
      const moved = range.measure(sizes);
      correct(moved, forgotten);
      publish();
      return moved + forgotten === 0 ? null : start;
    },
    settle: ({ drawn, model, tracks }) => {
      const before = previous ?? { model, tracks };
      previous = { model, tracks };
      const isRewrapped = before.tracks !== tracks;
      const outdated = isRewrapped
        ? "all"
        : before.model === model
          ? []
          : listReplaced(entries, before.model, model);
      const forgotten = range.invalidate(outdated);
      const moved = shift + forgotten;
      correct(shift, forgotten);
      shift = 0;
      layOut();
      // The gaps now drawn are those the correction was worked out against.
      const isLanding = isOwed && drawn === current;
      if (isLanding) isOwed = false;
      publish();
      return moved !== 0 || isLanding ? start : null;
    },
  };
}
