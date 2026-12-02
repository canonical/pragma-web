import type { ReactElement } from "react";
import { useState } from "react";
import Context from "./Context.js";
import createIconRegistry from "./createIconRegistry.js";
import type { IconProviderProps } from "./types.js";

/**
 * Shares icon symbols across the icons inside it. The first instance of each
 * icon stamps its glyph once, as a `<symbol>`, and every other instance of
 * that icon references it with `<use href="#…">`, so a page that repeats an
 * icon carries its paths once. Wrap the application root, or any subtree that
 * repeats icons. Outside a provider, each icon stamps its own symbol.
 *
 * The provider renders no element of its own.
 *
 * `import { IconProvider } from "@canonical/react-ds-global";`
 */
const IconProvider = ({ children }: IconProviderProps): ReactElement => {
  const [registry] = useState(createIconRegistry);
  return <Context.Provider value={registry}>{children}</Context.Provider>;
};

export default IconProvider;
