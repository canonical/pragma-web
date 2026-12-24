import { createContext } from "@lit/context";
import type { RootValue } from "./types.js";

/**
 * The key a part asks its nearest root by. Undefined is a root whose provider
 * has not come: the part waits. `Symbol.for`, so a controller from a second
 * copy of the package on one page still finds the first copy's root.
 */
const rootContext = createContext<RootValue | undefined>(
  Symbol.for("@canonical/dataviews-lit/root"),
);

export default rootContext;
