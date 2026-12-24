/**
 * The entry of `<ds-data-views-search>`: importing it registers the element,
 * and types its tag. Its default export is the class. Until it is imported the
 * tag is an unknown element, and draws only what is written inside it.
 *
 * @packageDocumentation
 */

import type DataViewsSearch from "./DataViewsSearch.js";

export { default } from "./DataViewsSearch.js";
export type { DataViewsSearchProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-search": DataViewsSearch;
  }
}
