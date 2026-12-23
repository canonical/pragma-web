import answerGraphQLRequest from "./answerGraphQLRequest.js";
import answerRestRequest from "./answerRestRequest.js";
import { API_SCENARIOS } from "./constants.js";
import createApiExecutor from "./createApiExecutor.js";
import type { ApiProblem, ApiRecord } from "./types.js";

/** The path of either endpoint, whatever prefix serves it, naming its scenario. */
const ENDPOINT = /\/(?:(api)\/([^/]+)\/machines|graphql\/([^/]+))$/;

/** The variables a GraphQL request's body carries, or null for another operation's. */
const readVariables = (
  body: unknown,
): Readonly<Record<string, unknown>> | null => {
  if (
    typeof body !== "object" ||
    body === null ||
    !("operationName" in body) ||
    body.operationName !== "MachinesQuery"
  ) {
    return null;
  }
  const variables = "variables" in body ? body.variables : undefined;
  return typeof variables === "object" && variables !== null
    ? { ...variables }
    : {};
};

/** An answer to a request neither endpoint serves. */
const refuse = (status: number, reason: string): Response =>
  Response.json({ reason } satisfies ApiProblem, { status });

/**
 * Create the machine API over a set of records: one function from a request
 * to its answer, serving `GET /api/<scenario>/machines` and
 * `POST /graphql/<scenario>` under any origin and prefix. Any other request
 * is answered 404, and the `unanswered` scenario never is. Each answer
 * depends on its request alone.
 *
 * @note Impure: the requests share an executor that keeps the last query it
 * ran.
 */
export default function createExampleApi(
  records: readonly ApiRecord[],
): (request: Request) => Promise<Response> {
  const execute = createApiExecutor(records);
  return async (request) => {
    const { pathname, searchParams } = new URL(request.url);
    const [, rest, restScenario, graphQLScenario] =
      ENDPOINT.exec(pathname) ?? [];
    const scenario = API_SCENARIOS.find(
      (name) => name === (restScenario ?? graphQLScenario),
    );
    const method = rest === undefined ? "POST" : "GET";
    if (scenario === undefined || request.method !== method) {
      return refuse(404, `no endpoint serves ${request.method} ${pathname}`);
    }
    if (scenario === "unanswered") {
      return new Promise<never>(() => {});
    }
    if (rest !== undefined) {
      return answerRestRequest(execute, scenario, searchParams);
    }
    const body: unknown = await request.json().catch(() => null);
    const variables = readVariables(body);
    return variables === null
      ? refuse(400, "this endpoint answers MachinesQuery alone")
      : answerGraphQLRequest(execute, scenario, variables);
  };
}
