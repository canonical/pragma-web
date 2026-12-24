import type { ReadonlyChannel } from "@canonical/dataviews-core";
import type { Observed } from "./types.js";

/**
 * Bind one place in a template to a channel: a change writes that place and
 * updates no element. It is how a cell draws its row's `selected`.
 *
 * @param channel - The channel followed while the place is in the page.
 * @param select - Reads what is written there; the value itself when left out,
 * so a boolean is written as "true" or "false".
 * @returns What a template takes in the place of a value.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare function observe<TValue, TSelected = TValue>(
  channel: ReadonlyChannel<TValue>,
  select?: (value: TValue) => TSelected,
): Observed;

export default observe;
