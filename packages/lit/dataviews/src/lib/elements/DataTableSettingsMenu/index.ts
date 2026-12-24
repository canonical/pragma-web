/**
 * The entry of `<ds-data-table-settings-menu>`: importing it registers the element, and types
 * its tag. Its default export is the class.
 *
 * @packageDocumentation
 */

import type DataTableSettingsMenu from "./DataTableSettingsMenu.js";

export { default } from "./DataTableSettingsMenu.js";
export type { DataTableSettingsMenuProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-table-settings-menu": DataTableSettingsMenu;
  }
}
