import type { MoveColumnConfig, PreferencePatch } from "./types.js";
/**
 * The change that moves one shown column past the shown column beside it,
 * or null where it cannot move that way: a column the renderer does not
 * declare, a hidden one, or the first shown column moved back or the last
 * moved on. Hidden columns keep their places: a move steps over them, so
 * every move changes what a reader sees.
 *
 * The order written keeps every id the stored order held where it stood:
 * the declared columns take the stored places of declared columns in their
 * new order, and those the stored order does not name follow. The ids of
 * columns the renderer no longer declares stay in place.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function moveColumn({ table, columns, presentation, id, offset, }: MoveColumnConfig): PreferencePatch | null;
