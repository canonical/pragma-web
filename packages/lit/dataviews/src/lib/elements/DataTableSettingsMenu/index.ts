/**
 * The entry of `<ds-data-table-settings-menu>`: importing it registers the
 * element, and types its tag. Its default export is the class. Until it is
 * imported the tag is an unknown element, and draws only what is written inside
 * it.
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
