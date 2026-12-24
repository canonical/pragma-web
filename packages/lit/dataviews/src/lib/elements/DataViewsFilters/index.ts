/**
 * The entry of `<ds-data-views-filters>`: importing it registers the element,
 * and types its tag. Its default export is the class. Until it is imported the
 * tag is an unknown element, and draws only what is written inside it.
 *
 * @packageDocumentation
 */

import type DataViewsFilters from "./DataViewsFilters.js";

export { default } from "./DataViewsFilters.js";
export type { DataViewsFiltersProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-filters": DataViewsFilters;
  }
}
