import type { PrismSearchQuery } from "../searchQuery/index.js";

export interface ThingResultsProps {
  /** The search query's variables, from `searchVariables`. */
  readonly variables: PrismSearchQuery["variables"];
  /** What the reader typed, as the count quotes it. */
  readonly query: string;
}
