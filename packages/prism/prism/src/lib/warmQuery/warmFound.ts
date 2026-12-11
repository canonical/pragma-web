import { StatusResponse } from "@canonical/router-core";
import {
  createOperationDescriptor,
  type Environment,
  type GraphQLTaggedNode,
  getRequest,
  type OperationType,
} from "relay-runtime";
import warmQuery from "./warmQuery.js";

/**
 * Fetch a query ahead of its page, as `warmQuery` does, then answer the page
 * with a 404 when the graph has nothing at the address: a route's `warm`
 * for a page about one thing or one term. When the fetch fails or the
 * navigation is abandoned, it does not decide, so the page says the graph
 * did not answer.
 *
 * @param environment - The environment the page reads from.
 * @param query - The compiled query.
 * @param variables - The query's variables.
 * @param isFound - Whether the answer names something.
 * @param options.signal - Stops the fetch.
 * @throws A `StatusResponse` with status 404 when the answer names nothing.
 */
export default async function warmFound<TQuery extends OperationType>(
  environment: Environment,
  query: GraphQLTaggedNode,
  variables: TQuery["variables"],
  isFound: (answer: TQuery["response"]) => boolean,
  { signal }: { readonly signal?: AbortSignal } = {},
): Promise<void> {
  await warmQuery<TQuery>(environment, query, variables, { signal });

  if (signal?.aborted) return;

  const operation = createOperationDescriptor(getRequest(query), variables);
  const answer = environment.lookup(operation.fragment).data as
    | TQuery["response"]
    | undefined;

  if (answer && !isFound(answer)) {
    throw new StatusResponse(404);
  }
}
