/**
 * The entry of `<ds-data-views-sort-panel>`: importing it registers the element, and types
 * its tag. Its default export is the class.
 *
 * @packageDocumentation
 */

import type DataViewsSortPanel from "./DataViewsSortPanel.js";

export { default } from "./DataViewsSortPanel.js";
export type { DataViewsSortPanelProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-sort-panel": DataViewsSortPanel;
  }
}
