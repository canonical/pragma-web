import { localGraphExecutor } from "relay-runtime-network";

/**
 * Runs each operation in-process against the mock catalog schema, so the
 * boilerplate works with no GraphQL server: the library's local graph
 * recipe. The schema, and graphql-js with it, is imported on the first
 * operation, so neither reaches the browser bundle of an application that
 * sets an endpoint.
 */
const localExecutor = localGraphExecutor({
  kind: "local-schema",
  execute: async (context) => {
    const { text } = context.operation;

    if (!text) {
      throw new Error(
        "The local mock schema needs the operation's text; persisted queries are not supported.",
      );
    }

    const { executeLocalOperation } = await import("./schema.js");

    return executeLocalOperation({ text, variables: context.variables });
  },
});

export default localExecutor;
