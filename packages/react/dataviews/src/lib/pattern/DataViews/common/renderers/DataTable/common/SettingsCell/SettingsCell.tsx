import type { ReactElement } from "react";
import {
  DataTableSettingsMenu,
  SettingsMenuContext,
} from "../../../../../../../subcomponent/DataTableSettingsMenu/index.js";
import type { SettingsCellProps } from "./types.js";

const componentCssClassName = "ds data-table-settings-cell";

/**
 * The header's settings cell, ending the header row: it draws the settings
 * as given, handing the menu's facts to `DataTableSettingsMenu` when that is
 * what the settings are.
 *
 * @implements ds:apps.subcomponent.data_table-settings_cell
 */
export default function SettingsCell({
  settings,
  menu,
  reserve,
  className,
  ...rest
}: SettingsCellProps): ReactElement {
  return (
    <th
      {...rest}
      scope="col"
      data-control="settings"
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      ref={reserve}
    >
      {settings.type === DataTableSettingsMenu ? (
        <SettingsMenuContext value={menu}>{settings}</SettingsMenuContext>
      ) : (
        settings
      )}
    </th>
  );
}
