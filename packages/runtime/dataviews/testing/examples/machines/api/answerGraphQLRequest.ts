import readGraphQLQuery from "./readGraphQLQuery.js";
import type { ApiExecutor, ApiScenario, MachinesData } from "./types.js";

/** One `MachinesQuery` answer: a page, or errors and no data. */
type MachinesAnswer =
  | { readonly data: MachinesData }
  | { readonly errors: readonly { readonly message: string }[] };

/** A cursor the endpoint hands back for the page starting after `offset`. */
const spellCursor = (offset: number): string => btoa(String(offset));

/** One answer, a page or an error, as the endpoint sends it. */
const respond = (body: MachinesAnswer): Response => Response.json(body);

/** An answer carrying one error message and no data. */
const fail = (message: string): Response => respond({ errors: [{ message }] });

/**
 * Answer one request to the GraphQL machine endpoint,
 * `POST /graphql/<scenario>`: `MachinesQuery` answers a forward connection
 * with no total. The answer depends on the scenario and the variables alone.
 */
export default function answerGraphQLRequest(
  execute: ApiExecutor,
  scenario: Exclude<ApiScenario, "unanswered">,
  variables: Readonly<Record<string, unknown>>,
): Response {
  if (scenario === "down") {
    return fail("the machine inventory is unavailable");
  }
  const read = readGraphQLQuery(variables);
  if ("reason" in read) {
    return fail(read.reason);
  }
  if (scenario === "first-page-only" && read.offset > 0) {
    return fail("the machines past the first page are unavailable");
  }
  const {
    rows: page,
    matched,
    facets,
  } = execute(read.query, read.offset, read.first);
  const end = read.offset + page.length;
  return respond({
    data: {
      machines: {
        totalCount: null,
        facets,
        pageInfo: {
          endCursor: page.length === 0 ? null : spellCursor(end),
          hasNextPage: end < matched,
        },
        edges: page.map((node, position) => ({
          cursor: spellCursor(read.offset + position + 1),
          node,
        })),
      },
    },
  });
}
