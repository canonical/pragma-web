import type { ReactElement } from "react";
import { SETTINGS_MENU_MARK } from "../constants.js";

/**
 * Whether the settings a table was given are DataTableSettingsMenu itself,
 * told by its mark, so a table that places none never loads it. Pure.
 *
 * @param settings - The element given as the table's settings.
 * @returns True for the menu given directly.
 */
export default function isSettingsMenu(settings: ReactElement): boolean {
  const { type } = settings;
  return typeof type === "function" && SETTINGS_MENU_MARK in type;
}
