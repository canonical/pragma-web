import type { DisplayEntriesConfig, DisplayEntry } from "./types.js";
/**
 * The entries of one table body, in display order: the table's status row
 * when it has one, then a row per record unless the status replaces them.
 *
 * Each entry's id is unique across kinds — a record's is prefixed, so no
 * row identity can collide with the status row's — and each carries its
 * logical row position. A renderer keys, measures and indexes rows by these
 * entries rather than by array position.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function listDisplayEntries({ rowIds, status, }: DisplayEntriesConfig): readonly DisplayEntry[];
