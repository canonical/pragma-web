import type { ColumnCommandConfig, PreferencePatch } from "./types.js";
/**
 * The change that hides one column, or null where it cannot be hidden: a
 * column the renderer does not declare, one already hidden, one declared
 * `hideable: false`, or the last column shown, since at least one column
 * always shows. The hidden list keeps every id it held, those of columns
 * the table no longer declares included, and adds this one last.
 *
 * Hiding is presentation: the change is written to the arrangement, and
 * nothing the source is asked for moves.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function hideColumn({ table, columns, presentation, id, }: ColumnCommandConfig): PreferencePatch | null;
