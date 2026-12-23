import type { Predicate } from "../../../src/lib/query/index.js";

/** Spell one conjunct as a case writes it: `status isAny deployed,ready`. */
export default function spellConjunct({
  field,
  operator,
  operands,
}: Predicate): string {
  return `${field} ${operator} ${operands.join(",")}`;
}
