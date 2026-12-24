/**
 * The entry of `<ds-data-views-saved-views>`: importing it registers the element, and types
 * its tag. Its default export is the class.
 *
 * @packageDocumentation
 */

import type DataViewsSavedViews from "./DataViewsSavedViews.js";

export { default } from "./DataViewsSavedViews.js";
export type { DataViewsSavedViewsProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-saved-views": DataViewsSavedViews;
  }
}
