import type { ReactNode } from "react";

/**
 * The control that holds a composite's one tab stop, by its `data-control`
 * id. The host owns the stop, and moves focus itself.
 *
 * @experimental The contract serves the query bar's composites and may change.
 */
export type RovingContextValue = string;

/**
 * Props for RovingProvider, which renders no element of its own: it only
 * shares the tab stop with its children.
 *
 * @experimental The contract serves the query bar's composites and may change.
 */
export type RovingProviderProps = {
  /** The id of the control that holds the tab stop. */
  activeItem: RovingContextValue;
  /** The composite, whose controls read the stop. */
  children: ReactNode;
};
