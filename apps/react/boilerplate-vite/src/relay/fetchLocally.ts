import type { FetchFunction, GraphQLResponse } from "relay-runtime";

/**
 * Runs each operation in-process against the mock catalog schema, so the
 * boilerplate works with no GraphQL server. Pass it to `createEnvironment`
 * as `fetchFunction` when no endpoint is configured.
 *
 * The schema, and graphql-js with it, is imported on the first operation, so
 * neither reaches the browser bundle of an application that sets an endpoint.
 */
const fetchLocally: FetchFunction = async (operation, variables) => {
  if (!operation.text) {
    throw new Error(
      "The local mock schema needs the operation's text; persisted queries are not supported.",
    );
  }

  const { executeLocalOperation } = await import("./schema.js");

  return (await executeLocalOperation({
    text: operation.text,
    variables,
  })) as GraphQLResponse;
};

export default fetchLocally;
