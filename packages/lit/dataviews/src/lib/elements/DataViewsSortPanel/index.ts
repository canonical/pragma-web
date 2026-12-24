/**
 * The entry of `<ds-data-views-sort-panel>`: importing it registers the
 * element, and types its tag. Its default export is the class. Until it is
 * imported the tag is an unknown element, and draws only what is written inside
 * it.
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
