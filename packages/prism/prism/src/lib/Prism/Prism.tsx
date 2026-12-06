import type { ReactElement } from "react";
import PrismContext from "./context.js";
import type { PrismProps } from "./types.js";

/**
 * Passes the site's replacements for the four projections to every chip,
 * row, card and page header below it. A site that replaces none renders no
 * provider at all.
 */
export default function Prism({
  overrides,
  children,
}: PrismProps): ReactElement {
  return (
    <PrismContext.Provider value={overrides}>{children}</PrismContext.Provider>
  );
}
