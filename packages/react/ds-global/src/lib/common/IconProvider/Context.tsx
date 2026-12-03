import { createContext } from "react";
import type { IconRegistry } from "./types.js";

/**
 * The registry of the enclosing `IconProvider`; `null` outside one, where
 * every icon stamps its own symbol.
 */
const Context = createContext<IconRegistry | null>(null);

export default Context;
