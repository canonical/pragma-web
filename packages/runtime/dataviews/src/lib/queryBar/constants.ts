import type { QueryBarSession } from "../clauses/index.js";
import type { ListFocus } from "./types.js";

/** The id of the bar's own entry. */
export const ENTRY_ID = "entry";

/** The bar with nothing typed and no clause open. */
export const IDLE_SESSION: QueryBarSession = Object.freeze({
  text: "",
  draft: null,
  part: null,
  typed: "",
  invalid: null,
  activeItem: ENTRY_ID,
  focus: null,
});

/** The list under neither entry. */
export const CLOSED_LIST: ListFocus = Object.freeze({
  at: null,
  isDismissed: false,
  highlighted: null,
});
