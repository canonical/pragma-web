import { createContext } from "react";
import type { ContextOptions } from "./types.js";

/**
 * What every scene below a `MotionProvider` reads: the defaults, the settings that win over its own props, and
 * where to say how it plays. Outside a provider: no defaults, nothing forced, and nobody to tell.
 */
const Context = createContext<ContextOptions>({
  forced: {},
  dispatch: () => {},
});

export default Context;
