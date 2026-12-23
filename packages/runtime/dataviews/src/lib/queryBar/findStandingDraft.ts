import {
  listChipClauses,
  type QueryBarDraft,
  readRangeBound,
} from "../clauses/index.js";
import { arePredicatesEqual, type Predicate } from "../query/index.js";
import type { QueryState } from "../store/index.js";
import readAppliedDraft from "./readAppliedDraft.js";

/**
 * The clause of the query that asks what a conjunct does, as the draft an
 * edit starts from: a chip of its own, or one bound of a range. Undefined
 * where the query holds none. Pure.
 *
 * @param state - The query state.
 * @param asked - What the conjunct asks.
 * @returns The draft, or undefined.
 */
export default function findStandingDraft(
  state: QueryState,
  asked: Predicate,
): QueryBarDraft | undefined {
  for (const clause of listChipClauses(state)) {
    if (
      clause.kind === "predicate" &&
      arePredicatesEqual(clause.predicate, asked)
    ) {
      return readAppliedDraft(clause);
    }
    if (clause.kind !== "range") continue;
    if (arePredicatesEqual(clause.lower, asked)) {
      return readRangeBound(clause, 0, clause.lower);
    }
    if (arePredicatesEqual(clause.upper, asked)) {
      return readRangeBound(clause, 1, clause.upper);
    }
  }
  return undefined;
}
