import type { FetchPolicy } from "relay-runtime";
import type { PrismSearchQuery } from "../searchQuery/index.js";

export interface ThingResultsProps {
  /** The search query's variables, from `searchVariables`. */
  readonly variables: PrismSearchQuery["variables"];
  /** What the reader typed, as the count quotes it. */
  readonly query: string;
}

export interface ThingListProps extends ThingResultsProps {
  /** Relay's fetch policy: `store-only` on the server, which never fetches. */
  readonly fetchPolicy?: FetchPolicy;
  /** Changes when a failed search is tried again, so Relay asks again. */
  readonly fetchKey?: number;
}
