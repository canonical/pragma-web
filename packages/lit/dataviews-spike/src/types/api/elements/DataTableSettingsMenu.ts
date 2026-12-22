import { LitElement } from "lit";
import type { DataTableSettingsMenuProps } from "../types.js";

/**
 * Column visibility and order. Goes in a table's `settings`; reads the table.
 *
 * @implements ds:apps.subcomponent.data_table-settings_menu
 */
declare class DataTableSettingsMenu extends LitElement {}
interface DataTableSettingsMenu extends DataTableSettingsMenuProps {}
export default DataTableSettingsMenu;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-table-settings-menu": DataTableSettingsMenu;
  }
}
