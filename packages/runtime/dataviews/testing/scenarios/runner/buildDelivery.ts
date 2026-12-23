import type { SourceDelivery } from "../../../src/lib/result/index.js";
import buildPage from "../../buildPage.js";
import countAtLeast from "../../countAtLeast.js";
import countExactly from "../../countExactly.js";
import readId from "../../readId.js";
import type { CaseAnswer, CaseRecords } from "../cases/index.js";

/** What a source delivers for a case's answer, over the case's own records. */
export default function buildDelivery(
  answer: CaseAnswer,
  { rows }: CaseRecords,
): SourceDelivery {
  if ("failed" in answer) {
    const failure = { reason: answer.failed, cause: null, transient: null };
    return { status: "failed", failure };
  }
  if ("forbidden" in answer) {
    return { status: "forbidden", cause: null };
  }
  const { total, facets = {}, next } = answer;
  const matched =
    typeof total === "number"
      ? countExactly(total)
      : countAtLeast(total.atLeast);
  return {
    status: "succeeded",
    page: {
      ...buildPage(
        answer.rows.flatMap((wanted) =>
          typeof wanted === "string"
            ? rows.filter((row) => readId(row) === wanted)
            : [wanted],
        ),
      ),
      counts: { pageable: matched, matched },
      facets: Object.fromEntries(
        Object.entries(facets).map(([field, counts]) => [
          field,
          {
            kind: "values",
            values: Object.entries(counts).map(([value, count]) => ({
              value,
              count: countExactly(count),
            })),
          },
        ]),
      ),
      cursors: next === undefined ? null : { next, previous: null },
    },
  };
}
