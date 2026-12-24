import { createContext } from "@lit/context";
import type { SettingsValue } from "./types.js";

/**
 * The key the settings menu asks the table that draws it by. Undefined is a
 * table that has no settings, or cannot draw yet. `Symbol.for`, so a menu
 * from a second copy of the package on one page still finds the first copy's
 * table.
 */
const settingsContext = createContext<SettingsValue | undefined>(
  Symbol.for("@canonical/dataviews-lit/settings"),
);

export default settingsContext;
