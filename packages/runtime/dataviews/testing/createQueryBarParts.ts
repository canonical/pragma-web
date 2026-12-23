import { listChipClauses } from "../src/lib/clauses/index.js";
import createParts from "../src/lib/queryBar/createParts.js";
import readAppliedDraft from "../src/lib/queryBar/readAppliedDraft.js";
import type { PredicateDraft } from "../src/lib/queryBar/types.js";
import createMachineContext from "./createMachineContext.js";

/**
 * The pieces a query bar is made of, over two machines at a query, so each
 * can be tested without the machine around it.
 *
 * @param params - The query the page opens at.
 * @returns The pieces, what they said, and how to read the query.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createQueryBarParts(params = "") {
  const { context, said, listFilter } = createMachineContext(params);
  const parts = createParts(context, {}, () => false);
  const listClauses = () => listChipClauses(parts.scope.group.state.get());
  return {
    ...parts,
    provider: context.provider,
    said,
    listClauses,
    listFilter,
    /** The first clause as an edit of it opens. */
    readDraft: (): PredicateDraft => {
      const [first] = listClauses();
      const draft =
        first?.kind === "predicate" ? readAppliedDraft(first) : undefined;
      if (draft?.kind !== "predicate") throw new Error("no filter comes first");
      return draft;
    },
  };
}
