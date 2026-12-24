import { createContext } from "svelte";
import type { SettingsMenuContext } from "./types.js";

/**
 * What a table's settings cell puts in reach of the menu drawn in it, as
 * `[get, set, has]`: set by the cell while it initialises, and found nowhere
 * else.
 */
const settingsMenuContext = createContext<SettingsMenuContext>();

export default settingsMenuContext;
