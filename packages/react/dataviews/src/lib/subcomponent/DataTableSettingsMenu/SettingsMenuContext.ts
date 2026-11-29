import { createContext } from "react";
import type { SettingsMenuFacts } from "./types.js";

/**
 * The menu's facts and commands, which the table's settings cell provides
 * to `DataTable.SettingsMenu` given directly as `settings`; null anywhere
 * else.
 */
const SettingsMenuContext = createContext<SettingsMenuFacts | null>(null);

export default SettingsMenuContext;
