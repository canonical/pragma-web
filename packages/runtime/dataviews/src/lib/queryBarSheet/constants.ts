import type { FilterWalkState } from "./types.js";

/** The "Add filter" walk closed, nothing chosen. */
export const CLOSED_WALK: FilterWalkState = Object.freeze({
  step: "closed",
  field: null,
  operator: null,
  operands: [],
  typed: "",
  invalid: null,
});

/** The id of the button that starts the walk; its controls' start with it. */
export const WALK_ID = "add-filter";

/** The id of the walk's list, which holds the tab stop while it is empty. */
export const LIST_ID: string = `${WALK_ID}:list`;

/** The id of the walk's text field. */
export const INPUT_ID: string = `${WALK_ID}:input`;

/**
 * The id of what holds the filters form. The form's own group is "filters",
 * and takes focus itself.
 */
export const FILTERS_ID = "sheet-filters";
