import { LitElement } from "lit";

/**
 * Lays `ds-filter-options` out one per line. Slot `filters`.
 *
 * @implements ds:global_dataviews.subcomponent.filter_options-grid (proposed)
 */
declare class FilterOptionsGrid extends LitElement {}
export default FilterOptionsGrid;

declare global {
  interface HTMLElementTagNameMap {
    "ds-filter-options-grid": FilterOptionsGrid;
  }
}
