import { type QueryBarPart, spellOperand } from "../clauses/index.js";
import type { ScopeWords } from "../machine/index.js";
import type { PredicateDraft } from "./types.js";

/**
 * What an entry opens with on a part of a clause: a typed value as it is
 * spelled, and nothing where the value is one of a list or the part is
 * chosen. Pure.
 *
 * @param draft - The clause.
 * @param part - The part the entry takes.
 * @param words - The schema and the decimal separator the value is spelled with.
 * @returns The text.
 */
export default function readOpeningText(
  draft: PredicateDraft,
  part: QueryBarPart,
  { schema, messages }: ScopeWords,
): string {
  const definition = schema.findField(draft.field);
  const operand = draft.operands.at(0);
  return part === "value" &&
    definition?.kind !== "choices" &&
    operand !== undefined
    ? spellOperand(definition, operand, messages.decimalSeparator)
    : "";
}
