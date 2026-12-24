/**
 * The entry of `<ds-data-views-action-bar>`: importing it registers the element, and types
 * its tag. Its default export is the class.
 *
 * @packageDocumentation
 */

import type DataViewsActionBar from "./DataViewsActionBar.js";

export { default } from "./DataViewsActionBar.js";
export type { DataViewsActionBarProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-action-bar": DataViewsActionBar;
  }
}
