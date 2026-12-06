import {
  createOperationDescriptor,
  type Environment,
  type GraphQLTaggedNode,
  getRequest,
  type Variables,
} from "relay-runtime";
import type { ReplayRecords } from "./types.js";

/** The answers the server sent with the page, by the browser environment. */
const answersByEnvironment = new WeakMap<Environment, ReplayRecords>();

/** Remembers the answers the server sent for `environment` to replay. */
export function rememberServerAnswers(
  environment: Environment,
  records: ReplayRecords,
): void {
  answersByEnvironment.set(environment, records);
}

/** The JSON of `value` with its object keys sorted, to compare variables. */
function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) =>
    inner !== null && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(
          Object.entries(inner).sort(([left], [right]) =>
            left.localeCompare(right),
          ),
        )
      : inner,
  );
}

/**
 * Whether the server rendered `query` from its data: on the server, its data
 * is in the store; in the browser, the server sent its answer with the page.
 * A page reads it while rendering on the server and while hydrating, so both
 * passes choose the same markup.
 */
export function hasServerAnswer(
  environment: Environment,
  query: GraphQLTaggedNode,
  variables: Variables,
): boolean {
  const operation = createOperationDescriptor(getRequest(query), variables);
  const answers = answersByEnvironment.get(environment);

  if (answers === undefined) {
    return environment.check(operation).status === "available";
  }

  const expected = stableJson(operation.request.variables);

  return answers.some(
    (answer) =>
      answer.operation.name === operation.request.node.params.name &&
      stableJson(answer.variables ?? {}) === expected,
  );
}
