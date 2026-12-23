import type { QueryClause } from "../clauses/index.js";
import type { ScopeWords } from "../machine/index.js";
import presentDraft from "./presentDraft.js";
import presentRange from "./presentRange.js";
import presentRefused from "./presentRefused.js";
import readAppliedDraft from "./readAppliedDraft.js";
import type { OpenClause, QueryBarClause } from "./types.js";

/**
 * One clause of the query as data: every word its chip shows and speaks,
 * and its entry while one of its parts is edited. Pure.
 *
 * @param clause - The clause.
 * @param open - The open clause when it is this one, or null.
 * @param removeHref - Where removing it leads, or null.
 * @param words - The words it is shown in.
 * @returns The chip.
 */
export default function presentClause(
  clause: QueryClause,
  open: OpenClause | null,
  removeHref: string | null,
  words: ScopeWords,
): QueryBarClause {
  if (clause.kind === "refused") {
    return presentRefused(clause, removeHref, words);
  }
  if (clause.kind === "range") {
    return presentRange(clause, open, removeHref, words);
  }
  const draft = open?.draft ?? readAppliedDraft(clause);
  if (draft.kind === "predicate") {
    return presentDraft(draft, open, removeHref, words);
  }
  const { id } = clause;
  const spoken = words.messages.searchClause(draft.text);
  return {
    id,
    kind: "search",
    label: spoken,
    removeId: `${id}:remove`,
    removeLabel: words.messages.removeClause(spoken),
    removeHref,
    refusal: null,
    parts: [
      {
        id: `${id}:search`,
        part: "search",
        shown: draft.text,
        spoken: null,
        condition: null,
      },
    ],
    entry: null,
  };
}
