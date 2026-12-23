import { listChipClauses, nameRefused } from "../clauses/index.js";
import type { QueryCommand } from "../query/index.js";
import readContradictionId from "./readContradictionId.js";
import type { OpenClause, QueryBarScope, QueryBarState } from "./types.js";

/** One line below the field. */
type Notice = QueryBarState["notices"][number];

/** A notice nothing resolves but the reader. */
const PLAIN = { mergeLabel: null, mergeHref: null } as const;

/**
 * The lines below the field: why the open clause cannot apply, why each
 * refused clause did not, and which clauses can never both hold.
 *
 * @param scope - The query, and the words.
 * @param open - The open clause, or null.
 * @param spellCommand - Where a command leads, or null.
 * @returns The notices, in that order.
 */
export default function listNotices(
  scope: QueryBarScope,
  open: OpenClause | null,
  spellCommand: (command: QueryCommand) => string | null,
): readonly Notice[] {
  const { names, messages } = scope.readWords();
  const invalid = open?.invalid ?? null;
  const faults: readonly Notice[] =
    open === null || invalid === null
      ? []
      : [
          {
            id: "invalid",
            severity: "error",
            text: messages.filterRefused({
              reasons: [messages.clauseInvalid(invalid)],
              retained: open.draft.origin !== null,
            }),
            ...PLAIN,
          },
        ];
  const refusals = listChipClauses(scope.group.state.get()).flatMap(
    (clause): readonly Notice[] =>
      clause.kind === "refused"
        ? [
            {
              id: clause.id,
              severity: "error",
              text: messages.clauseRefused({
                name: nameRefused(clause.issue, names, messages),
                reason: clause.issue.reason,
              }),
              ...PLAIN,
            },
          ]
        : [],
  );
  const conflicts = scope.listContradictions().map((contradiction): Notice => {
    const { field, merge } = contradiction;
    const label = names.readFieldLabel(field);
    return {
      id: readContradictionId(contradiction),
      severity: "warning",
      text: messages.queryContradiction({ label }),
      mergeLabel: merge === null ? null : messages.mergeClauses({ label }),
      mergeHref:
        merge === null
          ? null
          : spellCommand({ kind: "editPredicates", ...merge }),
    };
  });
  return [...faults, ...refusals, ...conflicts];
}
