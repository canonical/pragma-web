import type { ReactElement } from "react";
import Context from "./Context.js";
import type { RovingProviderProps } from "./types.js";

/**
 * Shares one roving tab stop among the controls of a composite, such as the
 * chips and the entry of a query input's toolbar. The host owns the stop: it
 * says which control holds it, and moves focus there. It renders no element
 * of its own.
 */
export default function Provider({
  children,
  activeItem,
}: RovingProviderProps): ReactElement {
  return <Context.Provider value={activeItem}>{children}</Context.Provider>;
}
