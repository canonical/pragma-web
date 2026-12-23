import type { QueryBarSession } from "../clauses/index.js";
import type { ListFocus } from "./types.js";

/**
 * The id of the bar's own entry, for `data-control` and `type`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const ENTRY_ID = "entry";

/** The bar with nothing typed and no clause open. */
export const IDLE_SESSION: QueryBarSession = Object.freeze({
  text: "",
  draft: null,
  part: null,
  typed: "",
  invalid: null,
  activeItem: ENTRY_ID,
});

/** The list under neither entry. */
export const CLOSED_LIST: ListFocus = Object.freeze({
  at: null,
  isDismissed: false,
  highlighted: null,
});
