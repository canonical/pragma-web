import { createContext } from "react";
import type { PrismContextValue } from "./types.js";

/**
 * What is in force: no replacement and the plain text, unless a `Prism`
 * provider passes its own.
 */
const PrismContext = createContext<PrismContextValue>({
  overrides: {},
  Text: undefined,
});

export default PrismContext;
