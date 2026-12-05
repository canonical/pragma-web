import {
  createOperationDescriptor,
  type Environment,
  fetchQuery,
  type GraphQLTaggedNode,
  getRequest,
  type OperationType,
} from "relay-runtime";
import type { WarmQueryOptions } from "./types.js";

/**
 * Fetch a query into a Relay environment ahead of the page that reads it:
 * the body of a route's `warm`. It does nothing when the store already holds
 * the answer, as it does for the page the server rendered.
 *
 * @param environment - The environment the page reads from; a route's `warm`
 *   receives it in the router's `context`.
 * @param query - The compiled query.
 * @param variables - The query's variables.
 * @returns A promise that settles when the answer is in the store, or at once
 *   when the signal aborts; it rejects when the query fails. The server waits
 *   for it before rendering; navigation in the browser does not.
 */
export default function warmQuery<TQuery extends OperationType>(
  environment: Environment,
  query: GraphQLTaggedNode,
  variables: TQuery["variables"],
  { signal }: WarmQueryOptions = {},
): Promise<void> {
  const operation = createOperationDescriptor(getRequest(query), variables);

  if (signal?.aborted || environment.check(operation).status === "available") {
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    const subscription = fetchQuery<TQuery>(
      environment,
      query,
      variables,
    ).subscribe({ complete: () => resolve(), error: reject });

    signal?.addEventListener(
      "abort",
      () => {
        subscription.unsubscribe();
        resolve();
      },
      { once: true },
    );
  });
}
