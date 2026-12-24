/**
 * The entry of `<ds-data-views-query-bar>`: importing it registers the element,
 * and types its tag. Its default export is the class. Until it is imported the
 * tag is an unknown element, and draws only what is written inside it.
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
