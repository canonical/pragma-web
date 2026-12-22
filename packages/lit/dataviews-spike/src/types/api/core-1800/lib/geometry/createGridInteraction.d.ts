import type { ColumnLayout, GridInteraction } from "./types.js";
/**
 * Create the grid interaction record for one table's resize lifecycle,
 * bound to its layout record. A conflicting same-column update
 * invalidates the live preview; unrelated column updates are incorporated.
 * Preview coalescing to animation frames is the renderer's concern — the
 * machine clamps and publishes per preview call.
 *
 * @note Impure: holds the sizing a resize started from, writes the
 * column layout, and subscribes to it while observed.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createGridInteraction(layout: ColumnLayout): GridInteraction;
