import { type ReactElement, useMemo } from "react";
import PrismContext from "./context.js";
import type { PrismProps } from "./types.js";

/**
 * Passes the site's replacements for the four projections, and its
 * component for text from the graph, to everything below it. A site that
 * replaces nothing renders no provider at all.
 */
export default function Prism({
  overrides = {},
  Text,
  children,
}: PrismProps): ReactElement {
  const value = useMemo(() => ({ overrides, Text }), [overrides, Text]);

  return (
    <PrismContext.Provider value={value}>{children}</PrismContext.Provider>
  );
}
