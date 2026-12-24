/**
 * The entry of `<ds-data-views-pagination>`: importing it registers the
 * element, and types its tag. Its default export is the class. Until it is
 * imported the tag is an unknown element, and draws only what is written inside
 * it.
 *
 * @packageDocumentation
 */

import type DataViewsPagination from "./DataViewsPagination.js";

export { default } from "./DataViewsPagination.js";
export type { DataViewsPaginationProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-pagination": DataViewsPagination;
  }
}
