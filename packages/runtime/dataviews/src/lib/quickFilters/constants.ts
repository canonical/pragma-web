import type { FilterWalkState } from "./types.js";

/** Past this many options, a search narrows them. */
export const SEARCH_PAST = 10;

/** The "Add filter" walk closed, nothing chosen. */
export const CLOSED_WALK: FilterWalkState = Object.freeze({
  step: "closed",
  field: null,
  operator: null,
  operands: [],
  typed: "",
  invalid: null,
});
