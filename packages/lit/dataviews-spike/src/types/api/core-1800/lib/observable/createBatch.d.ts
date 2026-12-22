import type { Batch } from "./types.js";
/**
 * Create a batch: one commit over several channels, which take each value
 * at once and notify, each once, when the outermost move ends.
 *
 * @note Impure: holds the depth of the moves running and the notifications
 * they hold.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createBatch(): Batch;
