import type { ColumnCommandConfig, PreferencePatch } from "./types.js";
/**
 * The change that shows one hidden column again, or null where the column
 * is not hidden: one the renderer does not declare, or one already shown.
 * The hidden list keeps every other id it held, except a hideable column
 * it names that the arrangement shows anyway, because the list named every
 * column: that column is shown, so it leaves the list rather than being
 * hidden by the column shown beside it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function showColumn({ table, columns, presentation, id, }: ColumnCommandConfig): PreferencePatch | null;
