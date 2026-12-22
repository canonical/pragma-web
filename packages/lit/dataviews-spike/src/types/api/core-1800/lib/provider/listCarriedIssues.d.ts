import { type Slice } from "../query/index.js";
import type { QueryIssue } from "../result/index.js";
/**
 * The withheld clauses a destination still carries: those whose clause it
 * leaves as it is. A destination that changes a field's predicates — or the
 * search, for a refused search — replaces that refused clause, as the
 * command leading there would, so the clause is not carried into it.
 */
export default function listCarriedIssues(withheld: readonly QueryIssue[], from: Slice, to: Slice): readonly QueryIssue[];
