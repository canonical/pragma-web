import { createContext } from "svelte";
import type { ContentRegistry } from "./types.js";

/**
 * The contents of the nearest table's columns, as `[get, set, has]`: set by
 * a table while it initialises, and read by each `Content` inside it.
 */
const contentContext = createContext<ContentRegistry>();

export default contentContext;
