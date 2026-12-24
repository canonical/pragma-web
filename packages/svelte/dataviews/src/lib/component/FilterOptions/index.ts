import Grid from "./common/Grid/Grid.svelte";
import Root from "./FilterOptions.svelte";

/** The filter options, with their grid as a member: `FilterOptions.Grid`. */
export const FilterOptions = Object.assign(Root, { Grid });

export type {
  FilterOptionsGridProps,
  FilterOptionsOption,
  FilterOptionsProps,
} from "./types.js";
