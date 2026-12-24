import { createContext } from "svelte";
import type { TableContext } from "./types.js";

/**
 * The nearest table's value, as `[get, set, has]`: set by a table while it
 * initialises, and read by its own parts while they do.
 */
const tableContext = createContext<TableContext>();

export default tableContext;
