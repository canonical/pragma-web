import type { Facet } from "../../../../src/lib/index.js";
import readRestQuery from "./readRestQuery.js";
import type {
  ApiExecutor,
  ApiProblem,
  ApiRecord,
  ApiScenario,
} from "./types.js";

/** One page the REST endpoint answers with. */
type RestPage = {
  readonly items: readonly ApiRecord[];
  /** Records matching the query. */
  readonly matched: number;
  /** The facets the query asked for, keyed by field. */
  readonly facets: Readonly<Record<string, Facet>>;
};

/** A problem answer, with the status an HTTP backend sends it with. */
const respondWithProblem = (status: number, reason: string): Response =>
  Response.json({ reason } satisfies ApiProblem, { status });

/**
 * Answer one request to the REST machine endpoint,
 * `GET /api/<scenario>/machines`, by one term, page by number. The answer
 * depends on the scenario and the parameters alone.
 */
export default function answerRestRequest(
  execute: ApiExecutor,
  scenario: Exclude<ApiScenario, "unanswered">,
  params: URLSearchParams,
): Response {
  if (scenario === "down") {
    return respondWithProblem(503, "the machine inventory is unavailable");
  }
  const read = readRestQuery(params);
  if ("reason" in read) {
    return respondWithProblem(400, read.reason);
  }
  if (scenario === "first-page-only" && read.page > 1) {
    return respondWithProblem(
      503,
      "the machines past the first page are unavailable",
    );
  }
  const { rows, matched, facets } = execute(
    read.query,
    (read.page - 1) * read.size,
    read.size,
  );
  return Response.json({ items: rows, matched, facets } satisfies RestPage);
}
