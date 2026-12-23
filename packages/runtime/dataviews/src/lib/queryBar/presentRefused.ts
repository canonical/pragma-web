import { nameRefused, type QueryRefusedClause } from "../clauses/index.js";
import type { ScopeWords } from "../machine/index.js";
import type { QueryBarClause } from "./types.js";

/**
 * A refused clause as its chip shows it: one part, its parameter's name,
 * and why the source refused it. Pure.
 *
 * @param clause - The refused clause.
 * @param removeHref - Where removing it leads, or null.
 * @param words - The words it is shown in.
 * @returns The chip.
 */
export default function presentRefused(
  { id, issue }: QueryRefusedClause,
  removeHref: string | null,
  { names, messages }: ScopeWords,
): QueryBarClause {
  const name = nameRefused(issue, names, messages);
  return {
    id,
    kind: "refused",
    label: name,
    removeId: `${id}:remove`,
    removeLabel: messages.clearFilter(name),
    removeHref,
    refusal: messages.clauseRefused({ name, reason: issue.reason }),
    parts: [
      {
        id: `${id}:field`,
        part: "field",
        shown: name,
        spoken: null,
        condition: null,
      },
    ],
    entry: null,
  };
}
