/**
 * The entry of `<ds-data-views-query-bar>`: importing it registers the element, and types
 * its tag. Its default export is the class.
 *
 * @packageDocumentation
 */

import type DataViewsQueryBar from "./DataViewsQueryBar.js";

export { default } from "./DataViewsQueryBar.js";
export type { DataViewsQueryBarProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-query-bar": DataViewsQueryBar;
  }
}
