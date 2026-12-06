import type { Environment } from "relay-runtime";
import {
  type PrismSearchQuery,
  prismSearchQuery,
} from "../searchQuery/index.js";
import type { WarmQueryOptions } from "../warmQuery/index.js";
import { warmQuery } from "../warmQuery/index.js";
import searchVariables from "./searchVariables.js";

/**
 * Fetch the things matching a query into a Relay environment ahead of the
 * search page: the body of the search route's `warm`, for a site whose
 * search page finds things in the graph. It does nothing for an empty query.
 */
export default function warmSearch(
  environment: Environment,
  query: string,
  options?: WarmQueryOptions,
): Promise<void> {
  const variables = searchVariables(query);

  return variables
    ? warmQuery<PrismSearchQuery>(
        environment,
        prismSearchQuery,
        variables,
        options,
      )
    : Promise.resolve();
}
