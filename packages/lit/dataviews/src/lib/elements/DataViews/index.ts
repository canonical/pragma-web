/**
 * The entry of `<ds-data-views>`: importing it registers the element, and types
 * its tag. Its default export is the class.
 *
 * @packageDocumentation
 */

import type DataViews from "./DataViews.js";

export { default } from "./DataViews.js";
export type { DataViewsProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views": DataViews;
  }
}
