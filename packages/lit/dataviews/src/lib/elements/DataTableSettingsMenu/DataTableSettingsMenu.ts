import { LitElement } from "lit";
import type { DataTableSettingsMenuProps } from "./types.js";

/**
 * The table's settings: which columns show, and in what order. A table with
 * `settings` draws it; elsewhere it draws nothing and says so once in the
 * browser's console, and on the server it throws.
 *
 * @implements ds:apps.subcomponent.data_table-settings_menu
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataTableSettingsMenu extends LitElement {}
interface DataTableSettingsMenu extends DataTableSettingsMenuProps {}

export default DataTableSettingsMenu;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-table-settings-menu": DataTableSettingsMenu;
  }
}
