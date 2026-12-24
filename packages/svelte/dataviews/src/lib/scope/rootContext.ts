import { createContext } from "svelte";
import type { DataViewsRoot } from "./types.js";

/**
 * The enclosing root's value, as `[get, set, has]`: set by a root while it
 * initialises, and read by its parts and by `getDataViews` while they do.
 */
const rootContext = createContext<DataViewsRoot>();

export default rootContext;
